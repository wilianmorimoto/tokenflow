import { cache } from "react";
import { redirect } from "next/navigation";
import { auth, currentUser } from "@clerk/nextjs/server";
import { sql } from "./db";

export async function getCurrentUserId(): Promise<string | null> {
	const { userId } = await auth();
	return userId;
}

// Cria o usuário na tabela `users` no primeiro acesso (id_user é o id do Clerk)
export const ensureUser = cache(async (): Promise<string | null> => {
	const userId = await getCurrentUserId();
	if (!userId) return null;

	const existing = await sql`SELECT 1 FROM users WHERE id_user = ${userId} LIMIT 1`;
	if (existing.length > 0) return userId;

	const user = await currentUser();
	const name =
		[user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
		user?.username ||
		null;

	await sql`
		INSERT INTO users (id_user, name)
		VALUES (${userId}, ${name})
		ON CONFLICT (id_user) DO NOTHING
	`;

	return userId;
});

export async function requirePageUser(): Promise<string> {
	const userId = await ensureUser();
	if (!userId) redirect("/");
	return userId;
}