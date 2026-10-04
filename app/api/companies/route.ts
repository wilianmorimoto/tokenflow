import { NextResponse } from "next/server";
import { ensureUser } from "../../lib/auth";
import {
	createCompany,
	deleteCompany,
	listCompanies,
	parseCompanyId,
	parseCompanyName,
	updateCompany,
} from "../../lib/companies";

export const dynamic = "force-dynamic";

const unauthenticated = () =>
	NextResponse.json({ error: "unauthenticated" }, { status: 401 });

async function readBody(request: Request): Promise<Record<string, unknown>> {
	const body = await request.json().catch(() => null);
	return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
}

export async function GET() {
	const userId = await ensureUser();
	if (!userId) return unauthenticated();

	const companies = await listCompanies(userId);
	return NextResponse.json({ companies });
}

export async function POST(request: Request) {
	const userId = await ensureUser();
	if (!userId) return unauthenticated();

	const body = await readBody(request);
	const name = parseCompanyName(body.name);
	if (!name) {
		return NextResponse.json({ error: "invalid_name" }, { status: 400 });
	}

	const company = await createCompany(userId, name);
	return NextResponse.json({ company }, { status: 201 });
}

export async function PUT(request: Request) {
	const userId = await ensureUser();
	if (!userId) return unauthenticated();

	const body = await readBody(request);
	const idCompany = parseCompanyId(body.id_company);
	const name = parseCompanyName(body.name);
	if (!idCompany || !name) {
		return NextResponse.json({ error: "invalid_data" }, { status: 400 });
	}

	// Empresas de outros usuários também retornam 404
	const company = await updateCompany(userId, idCompany, name);
	if (!company) return NextResponse.json({ error: "not_found" }, { status: 404 });

	return NextResponse.json({ company });
}

export async function DELETE(request: Request) {
	const userId = await ensureUser();
	if (!userId) return unauthenticated();

	const body = await readBody(request);
	const idCompany = parseCompanyId(body.id_company);
	if (!idCompany) {
		return NextResponse.json({ error: "invalid_data" }, { status: 400 });
	}

	const deleted = await deleteCompany(userId, idCompany);
	if (!deleted) return NextResponse.json({ error: "not_found" }, { status: 404 });

	return NextResponse.json({ ok: true });
}