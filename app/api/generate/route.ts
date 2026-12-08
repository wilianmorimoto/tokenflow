import { NextResponse } from "next/server";
import { ensureUser } from "../../lib/auth";
import {
	completeTurn,
	createConversation,
	getUserConversation,
	listConversationPrompts,
	parseConversationId,
} from "../../lib/conversations";
import { getUserDesignSystem, parseDesignSystemId } from "../../lib/design-systems";
import { classifyError, streamComponent } from "../../lib/gemini";
import {
	MAX_TURNS,
	buildSystemPrompt,
	buildTitle,
	buildUserPrompt,
	createFenceStripper,
	parsePrompt,
} from "../../lib/prompt-builder";
import { RATE_LIMIT, RATE_WINDOW_SECONDS, countRecentPrompts } from "../../lib/prompt-logs";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function readBody(request: Request): Promise<Record<string, unknown>> {
	const body = await request.json().catch(() => null);
	return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
}

export async function POST(request: Request) {
	const userId = await ensureUser();
	if (!userId) return NextResponse.json({ error: "unauthenticated" }, { status: 401 });

	const body = await readBody(request);
	const prompt = parsePrompt(body.prompt);
	const requestedConversation = body.id_conversation === undefined ? null : parseConversationId(body.id_conversation);
	if (!prompt || (body.id_conversation !== undefined && !requestedConversation)) {
		return NextResponse.json({ error: "invalid_data" }, { status: 400 });
	}

	// Conversas e design systems de outros usuários também retornam 404
	const conversation = requestedConversation ? await getUserConversation(userId, requestedConversation) : null;
	if (requestedConversation && !conversation) {
		return NextResponse.json({ error: "not_found" }, { status: 404 });
	}
	if (conversation && conversation.turns >= MAX_TURNS) {
		return NextResponse.json({ error: "turn_limit" }, { status: 409 });
	}

	// O design system fica travado na conversa
	const idDesignSystem = conversation ? conversation.id_design_system : parseDesignSystemId(body.id_design_system);
	if (!idDesignSystem) return NextResponse.json({ error: "invalid_data" }, { status: 400 });

	const designSystem = await getUserDesignSystem(userId, idDesignSystem);
	if (!designSystem) return NextResponse.json({ error: "not_found" }, { status: 404 });

	if ((await countRecentPrompts(userId)) >= RATE_LIMIT) {
		return NextResponse.json(
			{ error: "rate_limited" },
			{ status: 429, headers: { "Retry-After": String(RATE_WINDOW_SECONDS) } },
		);
	}

	// Continuação: o modelo recebe o código atual e os pedidos anteriores
	const context =
		conversation && conversation.code_generated !== ""
			? {
					code: conversation.code_generated,
					previousPrompts: (await listConversationPrompts(userId, conversation.id_conversation)).map(
						(item) => item.prompt,
					),
				}
			: undefined;

	// Lê o primeiro trecho antes de responder, para devolver um erro JSON se o Gemini falhar logo de início
	const chunks = streamComponent(buildSystemPrompt(designSystem), buildUserPrompt(prompt, context));
	const stripper = createFenceStripper();
	let firstOutput = "";
	try {
		while (firstOutput === "") {
			const next = await chunks.next();
			if (next.done) {
				firstOutput = stripper.flush();
				break;
			}
			firstOutput = stripper.push(next.value);
		}
	} catch (error) {
		console.error("Falha ao gerar com o Gemini:", error);
		const reason = classifyError(error);
		return NextResponse.json(
			{ error: "generation_failed", reason },
			{ status: reason === "missing_api_key" ? 500 : 502 },
		);
	}
	if (firstOutput === "") {
		return NextResponse.json({ error: "empty_response" }, { status: 502 });
	}

	const idConversation = conversation
		? conversation.id_conversation
		: await createConversation(userId, designSystem.id_design_system, buildTitle(prompt));

	const encoder = new TextEncoder();
	const stream = new ReadableStream<Uint8Array>({
		async start(controller) {
			let code = firstOutput;
			controller.enqueue(encoder.encode(firstOutput));
			try {
				for await (const chunk of chunks) {
					const text = stripper.push(chunk);
					if (text === "") continue;
					code += text;
					controller.enqueue(encoder.encode(text));
				}
				const rest = stripper.flush();
				if (rest !== "") {
					code += rest;
					controller.enqueue(encoder.encode(rest));
				}
				await completeTurn(userId, idConversation, designSystem.id_design_system, prompt, code);
				controller.close();
			} catch (error) {
				console.error("Falha durante a geração:", error);
				controller.error(error);
			}
		},
	});

	return new Response(stream, {
		headers: {
			"Content-Type": "text/plain; charset=utf-8",
			"Cache-Control": "no-store",
			"X-Content-Type-Options": "nosniff",
			"X-Conversation-Id": String(idConversation),
		},
	});
}