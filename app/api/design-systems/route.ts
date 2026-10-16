import { NextResponse } from "next/server";
import { ensureUser } from "../../lib/auth";
import { parseCompanyId } from "../../lib/companies";
import { parseTokens } from "../../lib/design-system-tokens";
import {
	createDesignSystem,
	deleteDesignSystem,
	listUserDesignSystems,
	parseDesignSystemId,
	updateDesignSystem,
} from "../../lib/design-systems";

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

	const designSystems = await listUserDesignSystems(userId);
	return NextResponse.json({ design_systems: designSystems });
}

export async function POST(request: Request) {
	const userId = await ensureUser();
	if (!userId) return unauthenticated();

	const body = await readBody(request);
	const idCompany = parseCompanyId(body.id_company);
	const parsed = parseTokens(body);
	if (!idCompany || !parsed.ok) {
		return NextResponse.json(
			{ error: "invalid_data", fields: parsed.ok ? [] : parsed.invalid },
			{ status: 400 },
		);
	}

	// Empresas de outros usuários também retornam 404
	const designSystem = await createDesignSystem(userId, idCompany, parsed.tokens);
	if (!designSystem) return NextResponse.json({ error: "not_found" }, { status: 404 });

	return NextResponse.json({ design_system: designSystem }, { status: 201 });
}

export async function PUT(request: Request) {
	const userId = await ensureUser();
	if (!userId) return unauthenticated();

	const body = await readBody(request);
	const idDesignSystem = parseDesignSystemId(body.id_design_system);
	const parsed = parseTokens(body);
	if (!idDesignSystem || !parsed.ok) {
		return NextResponse.json(
			{ error: "invalid_data", fields: parsed.ok ? [] : parsed.invalid },
			{ status: 400 },
		);
	}

	const designSystem = await updateDesignSystem(userId, idDesignSystem, parsed.tokens);
	if (!designSystem) return NextResponse.json({ error: "not_found" }, { status: 404 });

	return NextResponse.json({ design_system: designSystem });
}

export async function DELETE(request: Request) {
	const userId = await ensureUser();
	if (!userId) return unauthenticated();

	const body = await readBody(request);
	const idDesignSystem = parseDesignSystemId(body.id_design_system);
	if (!idDesignSystem) {
		return NextResponse.json({ error: "invalid_data" }, { status: 400 });
	}

	const deleted = await deleteDesignSystem(userId, idDesignSystem);
	if (!deleted) return NextResponse.json({ error: "not_found" }, { status: 404 });

	return NextResponse.json({ ok: true });
}