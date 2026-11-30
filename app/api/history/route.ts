import { NextResponse } from "next/server";
import { ensureUser } from "../../lib/auth";
import {
	deleteUserPromptLog,
	getUserPromptLogCode,
	listUserPromptLogs,
	parsePromptLogId,
} from "../../lib/prompt-logs";

export const dynamic = "force-dynamic";

const unauthenticated = () =>
	NextResponse.json({ error: "unauthenticated" }, { status: 401 });

const invalidData = () => NextResponse.json({ error: "invalid_data" }, { status: 400 });

export async function GET(request: Request) {
	const userId = await ensureUser();
	if (!userId) return unauthenticated();

	const params = new URL(request.url).searchParams;

	// ?id= devolve o código de uma geração; sem ele, devolve uma página da lista
	const idParam = params.get("id");
	if (idParam !== null) {
		const idPromptLog = parsePromptLogId(idParam);
		if (!idPromptLog) return invalidData();

		const code = await getUserPromptLogCode(userId, idPromptLog);
		if (code === null) return NextResponse.json({ error: "not_found" }, { status: 404 });
		return NextResponse.json({ code });
	}

	const beforeParam = params.get("before");
	const before = beforeParam === null ? null : parsePromptLogId(beforeParam);
	if (beforeParam !== null && before === null) return invalidData();

	return NextResponse.json(await listUserPromptLogs(userId, before));
}

export async function DELETE(request: Request) {
	const userId = await ensureUser();
	if (!userId) return unauthenticated();

	const body = await request.json().catch(() => null);
	const idPromptLog = parsePromptLogId(body && typeof body === "object" ? body.id_prompt_log : null);
	if (!idPromptLog) return invalidData();

	const deleted = await deleteUserPromptLog(userId, idPromptLog);
	if (!deleted) return NextResponse.json({ error: "not_found" }, { status: 404 });

	return NextResponse.json({ ok: true });
}