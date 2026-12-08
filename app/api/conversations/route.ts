import { NextResponse } from "next/server";
import { ensureUser } from "../../lib/auth";
import {
	deleteUserConversation,
	getUserConversation,
	listConversationPrompts,
	listUserConversations,
	parseConversationId,
	parseCursor,
	undoLastTurn,
} from "../../lib/conversations";

export const dynamic = "force-dynamic";

const unauthenticated = () =>
	NextResponse.json({ error: "unauthenticated" }, { status: 401 });

const invalidData = () => NextResponse.json({ error: "invalid_data" }, { status: 400 });

const notFound = () => NextResponse.json({ error: "not_found" }, { status: 404 });

async function readBody(request: Request): Promise<Record<string, unknown>> {
	const body = await request.json().catch(() => null);
	return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
}

async function conversationState(userId: string, idConversation: number) {
	const conversation = await getUserConversation(userId, idConversation);
	if (!conversation) return null;
	return { conversation, prompts: await listConversationPrompts(userId, idConversation) };
}

export async function GET(request: Request) {
	const userId = await ensureUser();
	if (!userId) return unauthenticated();

	const params = new URL(request.url).searchParams;

	// ?id= devolve uma conversa com o código final e os prompts; sem ele, devolve uma página da lista
	const idParam = params.get("id");
	if (idParam !== null) {
		const idConversation = parseConversationId(idParam);
		if (!idConversation) return invalidData();

		const state = await conversationState(userId, idConversation);
		return state ? NextResponse.json(state) : notFound();
	}

	const beforeParam = params.get("before");
	const before = beforeParam === null ? null : parseCursor(beforeParam);
	if (beforeParam !== null && !before) return invalidData();

	return NextResponse.json(await listUserConversations(userId, before));
}

// Desfaz a última alteração da conversa
export async function PATCH(request: Request) {
	const userId = await ensureUser();
	if (!userId) return unauthenticated();

	const body = await readBody(request);
	const idConversation = parseConversationId(body.id_conversation);
	if (!idConversation || body.action !== "undo") return invalidData();

	const current = await getUserConversation(userId, idConversation);
	if (!current) return notFound();
	if (current.turns < 2) return NextResponse.json({ error: "cannot_undo" }, { status: 409 });

	if (!(await undoLastTurn(userId, idConversation))) {
		return NextResponse.json({ error: "cannot_undo" }, { status: 409 });
	}

	const state = await conversationState(userId, idConversation);
	return state ? NextResponse.json(state) : notFound();
}

export async function DELETE(request: Request) {
	const userId = await ensureUser();
	if (!userId) return unauthenticated();

	const body = await readBody(request);
	const idConversation = parseConversationId(body.id_conversation);
	if (!idConversation) return invalidData();

	const deleted = await deleteUserConversation(userId, idConversation);
	return deleted ? NextResponse.json({ ok: true }) : notFound();
}