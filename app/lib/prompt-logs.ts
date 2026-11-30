import { sql } from "./db";

export const RATE_LIMIT = 10;
export const RATE_WINDOW_SECONDS = 60;
export const HISTORY_PAGE_SIZE = 20;

export type HistoryItem = {
	id_prompt_log: number;
	prompt: string;
	created_at: string;
	design_system_title: string;
	company_name: string;
};

export type HistoryPage = {
	items: HistoryItem[];
	next_cursor: number | null;
};

const MAX_INT = 2147483647;

// Aceita número (corpo JSON) ou texto numérico (query string)
export function parsePromptLogId(value: unknown): number | null {
	const id = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
	return typeof id === "number" && Number.isInteger(id) && id > 0 && id <= MAX_INT ? id : null;
}

export async function countRecentPrompts(userId: string): Promise<number> {
	const rows = await sql`
		SELECT COUNT(*)::int AS total
		FROM prompt_logs
		WHERE id_user = ${userId}
			AND created_at > NOW() - make_interval(secs => ${RATE_WINDOW_SECONDS})
	`;
	return (rows[0]?.total as number | undefined) ?? 0;
}

export async function createPromptLog(
	userId: string,
	idDesignSystem: number,
	prompt: string,
	codeGenerated: string,
): Promise<void> {
	await sql`
		INSERT INTO prompt_logs (id_user, id_design_system, prompt, code_generated)
		VALUES (${userId}, ${idDesignSystem}, ${prompt}, ${codeGenerated})
	`;
}

// Gerações concluídas do usuário, da mais recente para a mais antiga, sem o código (que é pesado)
export async function listUserPromptLogs(userId: string, before: number | null): Promise<HistoryPage> {
	const rows = await sql`
		SELECT pl.id_prompt_log, pl.prompt, pl.created_at,
			ds.title AS design_system_title, c.name AS company_name
		FROM prompt_logs pl
		JOIN design_systems ds ON ds.id_design_system = pl.id_design_system
		JOIN companies c ON c.id_company = ds.id_company
		WHERE pl.id_user = ${userId}
			AND pl.enabled = TRUE
			AND COALESCE(pl.code_generated, '') <> ''
			AND (${before}::int IS NULL OR pl.id_prompt_log < ${before}::int)
		ORDER BY pl.id_prompt_log DESC
		LIMIT ${HISTORY_PAGE_SIZE + 1}::int
	`;

	const hasMore = rows.length > HISTORY_PAGE_SIZE;
	const items = rows.slice(0, HISTORY_PAGE_SIZE).map((row) => ({
		id_prompt_log: row.id_prompt_log as number,
		prompt: (row.prompt as string | null) ?? "",
		created_at: new Date(row.created_at as string | Date).toISOString(),
		design_system_title: (row.design_system_title as string | null) ?? "",
		company_name: (row.company_name as string | null) ?? "",
	}));

	return { items, next_cursor: hasMore ? items[items.length - 1].id_prompt_log : null };
}

// Logs de outros usuários retornam null, como se não existissem
export async function getUserPromptLogCode(userId: string, idPromptLog: number): Promise<string | null> {
	const rows = await sql`
		SELECT code_generated
		FROM prompt_logs
		WHERE id_prompt_log = ${idPromptLog}
			AND id_user = ${userId}
			AND enabled = TRUE
	`;
	return (rows[0]?.code_generated as string | null | undefined) ?? null;
}

export async function deleteUserPromptLog(userId: string, idPromptLog: number): Promise<boolean> {
	const rows = await sql`
		UPDATE prompt_logs
		SET enabled = FALSE
		WHERE id_prompt_log = ${idPromptLog}
			AND id_user = ${userId}
			AND enabled = TRUE
		RETURNING id_prompt_log
	`;
	return rows.length > 0;
}