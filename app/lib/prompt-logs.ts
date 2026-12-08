import { sql } from "./db";

export const RATE_LIMIT = 10;
export const RATE_WINDOW_SECONDS = 60;

export async function countRecentPrompts(userId: string): Promise<number> {
	const rows = await sql`
		SELECT COUNT(*)::int AS total
		FROM prompt_logs
		WHERE id_user = ${userId}
			AND created_at > NOW() - make_interval(secs => ${RATE_WINDOW_SECONDS})
	`;
	return (rows[0]?.total as number | undefined) ?? 0;
}