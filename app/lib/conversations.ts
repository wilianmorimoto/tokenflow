import { sql } from "./db";

export const HISTORY_PAGE_SIZE = 20;

export type ConversationSummary = {
	id_conversation: number;
	title: string;
	turns: number;
	updated_at: string;
	design_system_title: string;
	company_name: string;
};

export type ConversationPage = {
	items: ConversationSummary[];
	next_cursor: string | null;
};

export type Conversation = {
	id_conversation: number;
	id_design_system: number;
	title: string;
	code_generated: string;
	turns: number;
	design_system_title: string;
	company_name: string;
};

export type ConversationPrompt = {
	id_prompt_log: number;
	prompt: string;
};

const MAX_INT = 2147483647;
const CURSOR = /^(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:[+-]\d{2}(?::\d{2})?|Z))\|(\d{1,10})$/;

// Aceita número (corpo JSON) ou texto numérico (query string)
export function parseConversationId(value: unknown): number | null {
	const id = typeof value === "string" && /^\d+$/.test(value) ? Number(value) : value;
	return typeof id === "number" && Number.isInteger(id) && id > 0 && id <= MAX_INT ? id : null;
}

export function parseCursor(value: unknown): { at: string; id: number } | null {
	if (typeof value !== "string") return null;
	const match = CURSOR.exec(value);
	if (!match) return null;
	const id = parseConversationId(match[2]);
	return id ? { at: match[1], id } : null;
}

// Só cria se o design system já foi validado como do usuário
export async function createConversation(
	userId: string,
	idDesignSystem: number,
	title: string,
): Promise<number> {
	const rows = await sql`
		INSERT INTO conversations (id_user, id_design_system, title)
		VALUES (${userId}, ${idDesignSystem}, ${title})
		RETURNING id_conversation
	`;
	return rows[0].id_conversation as number;
}

// Conversas de outros usuários retornam null, como se não existissem
export async function getUserConversation(userId: string, idConversation: number): Promise<Conversation | null> {
	const rows = await sql`
		SELECT c.id_conversation, c.id_design_system, c.title, c.code_generated, c.turns,
			ds.title AS design_system_title, co.name AS company_name
		FROM conversations c
		JOIN design_systems ds ON ds.id_design_system = c.id_design_system
		JOIN companies co ON co.id_company = ds.id_company
		WHERE c.id_conversation = ${idConversation}
			AND c.id_user = ${userId}
			AND c.enabled = TRUE
	`;
	const row = rows[0];
	if (!row) return null;
	return {
		id_conversation: row.id_conversation as number,
		id_design_system: row.id_design_system as number,
		title: row.title as string,
		code_generated: (row.code_generated as string | null) ?? "",
		turns: row.turns as number,
		design_system_title: (row.design_system_title as string | null) ?? "",
		company_name: (row.company_name as string | null) ?? "",
	};
}

export async function listConversationPrompts(userId: string, idConversation: number): Promise<ConversationPrompt[]> {
	const rows = await sql`
		SELECT id_prompt_log, prompt
		FROM prompt_logs
		WHERE id_conversation = ${idConversation}
			AND id_user = ${userId}
			AND enabled = TRUE
		ORDER BY id_prompt_log
	`;
	return rows.map((row) => ({
		id_prompt_log: row.id_prompt_log as number,
		prompt: (row.prompt as string | null) ?? "",
	}));
}

// Grava o prompt e sobrescreve o código final da conversa em uma única instrução
export async function completeTurn(
	userId: string,
	idConversation: number,
	idDesignSystem: number,
	prompt: string,
	code: string,
): Promise<void> {
	await sql`
		WITH turn AS (
			INSERT INTO prompt_logs (id_user, id_design_system, id_conversation, prompt, code_generated)
			VALUES (${userId}, ${idDesignSystem}, ${idConversation}, ${prompt}, ${code})
			RETURNING id_prompt_log
		)
		UPDATE conversations
		SET code_generated = ${code}, turns = turns + 1, updated_at = NOW()
		WHERE id_conversation = ${idConversation}
			AND id_user = ${userId}
			AND enabled = TRUE
	`;
}

// Volta o código para o do prompt anterior e descarta o último prompt; exige pelo menos 2 prompts
export async function undoLastTurn(userId: string, idConversation: number): Promise<boolean> {
	const rows = await sql`
		WITH last AS (
			SELECT pl.id_prompt_log
			FROM prompt_logs pl
			WHERE pl.id_conversation = ${idConversation}
				AND pl.id_user = ${userId}
				AND pl.enabled = TRUE
				AND EXISTS (
					SELECT 1 FROM conversations c
					WHERE c.id_conversation = ${idConversation} AND c.id_user = ${userId} AND c.enabled = TRUE
				)
			ORDER BY pl.id_prompt_log DESC
			LIMIT 1
		), prev AS (
			SELECT pl.code_generated
			FROM prompt_logs pl
			WHERE pl.id_conversation = ${idConversation}
				AND pl.id_user = ${userId}
				AND pl.enabled = TRUE
				AND pl.id_prompt_log < (SELECT id_prompt_log FROM last)
			ORDER BY pl.id_prompt_log DESC
			LIMIT 1
		), dropped AS (
			UPDATE prompt_logs
			SET enabled = FALSE
			WHERE id_prompt_log = (SELECT id_prompt_log FROM last)
				AND EXISTS (SELECT 1 FROM prev)
			RETURNING id_prompt_log
		)
		UPDATE conversations
		SET code_generated = (SELECT code_generated FROM prev), turns = turns - 1, updated_at = NOW()
		WHERE id_conversation = ${idConversation}
			AND id_user = ${userId}
			AND enabled = TRUE
			AND turns >= 2
			AND EXISTS (SELECT 1 FROM prev)
		RETURNING id_conversation
	`;
	return rows.length > 0;
}

// Conversas com pelo menos uma geração concluída, da atualizada mais recentemente para a mais antiga
export async function listUserConversations(
	userId: string,
	before: { at: string; id: number } | null,
): Promise<ConversationPage> {
	const beforeAt = before?.at ?? null;
	const beforeId = before?.id ?? null;
	const rows = await sql`
		SELECT c.id_conversation, c.title, c.turns, c.updated_at, c.updated_at::text AS updated_cursor,
			ds.title AS design_system_title, co.name AS company_name
		FROM conversations c
		JOIN design_systems ds ON ds.id_design_system = c.id_design_system
		JOIN companies co ON co.id_company = ds.id_company
		WHERE c.id_user = ${userId}
			AND c.enabled = TRUE
			AND c.turns > 0
			AND c.code_generated <> ''
			AND (${beforeAt}::timestamptz IS NULL
				OR (c.updated_at, c.id_conversation) < (${beforeAt}::timestamptz, ${beforeId}::int))
		ORDER BY c.updated_at DESC, c.id_conversation DESC
		LIMIT ${HISTORY_PAGE_SIZE + 1}::int
	`;

	const hasMore = rows.length > HISTORY_PAGE_SIZE;
	const page = rows.slice(0, HISTORY_PAGE_SIZE);
	const items = page.map((row) => ({
		id_conversation: row.id_conversation as number,
		title: row.title as string,
		turns: row.turns as number,
		updated_at: new Date(row.updated_at as string | Date).toISOString(),
		design_system_title: (row.design_system_title as string | null) ?? "",
		company_name: (row.company_name as string | null) ?? "",
	}));

	const last = page[page.length - 1];
	return {
		items,
		next_cursor: hasMore && last ? `${last.updated_cursor as string}|${last.id_conversation as number}` : null,
	};
}

export async function deleteUserConversation(userId: string, idConversation: number): Promise<boolean> {
	const rows = await sql`
		UPDATE conversations
		SET enabled = FALSE
		WHERE id_conversation = ${idConversation}
			AND id_user = ${userId}
			AND enabled = TRUE
		RETURNING id_conversation
	`;
	return rows.length > 0;
}