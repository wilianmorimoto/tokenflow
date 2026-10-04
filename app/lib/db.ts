import { neon } from "@neondatabase/serverless";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
	throw new Error("DATABASE_URL não está definida. Verifique o arquivo .env.local.");
}

export const sql = neon(connectionString);