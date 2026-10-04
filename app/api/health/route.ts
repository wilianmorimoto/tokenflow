import { NextResponse } from "next/server";
import { sql } from "../../lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
	try {
		const rows = await sql`SELECT NOW() AS now`;
		return NextResponse.json({ ok: true, now: rows[0].now });
	} catch (error) {
		console.error("Falha no health check do banco:", error);
		return NextResponse.json({ ok: false }, { status: 500 });
	}
}