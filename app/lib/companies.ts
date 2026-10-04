import { sql } from "./db";

export type Company = {
	id_company: number;
	name: string;
};

export function parseCompanyName(value: unknown): string | null {
	if (typeof value !== "string") return null;
	const name = value.trim();
	if (name.length === 0 || name.length > 255) return null;
	return name;
}

export function parseCompanyId(value: unknown): number | null {
	return typeof value === "number" && Number.isInteger(value) && value > 0
		? value
		: null;
}

// Toda consulta passa por user_companies para isolar as empresas por usuário
export async function listCompanies(userId: string): Promise<Company[]> {
	const rows = await sql`
		SELECT c.id_company, c.name
		FROM companies c
		JOIN user_companies uc ON uc.id_company = c.id_company
		WHERE uc.id_user = ${userId}
			AND c.enabled = TRUE
		ORDER BY c.name
	`;
	return rows as Company[];
}

// Cria a empresa e o vínculo com o usuário em um único comando, de forma atômica
export async function createCompany(userId: string, name: string): Promise<Company> {
	const rows = await sql`
		WITH new_company AS (
			INSERT INTO companies (name) VALUES (${name})
			RETURNING id_company, name
		), new_link AS (
			INSERT INTO user_companies (id_user, id_company)
			SELECT ${userId}, id_company FROM new_company
		)
		SELECT id_company, name FROM new_company
	`;
	return rows[0] as Company;
}

export async function updateCompany(
	userId: string,
	idCompany: number,
	name: string,
): Promise<Company | null> {
	const rows = await sql`
		UPDATE companies
		SET name = ${name}
		WHERE id_company = ${idCompany}
			AND enabled = TRUE
			AND id_company IN (SELECT id_company FROM user_companies WHERE id_user = ${userId})
		RETURNING id_company, name
	`;
	return (rows[0] as Company | undefined) ?? null;
}

// Exclusão lógica (enabled = FALSE) da empresa e de todos os seus design systems
export async function deleteCompany(userId: string, idCompany: number): Promise<boolean> {
	const rows = await sql`
		WITH deleted_company AS (
			UPDATE companies
			SET enabled = FALSE
			WHERE id_company = ${idCompany}
				AND enabled = TRUE
				AND id_company IN (SELECT id_company FROM user_companies WHERE id_user = ${userId})
			RETURNING id_company
		), deleted_design_systems AS (
			UPDATE design_systems
			SET enabled = FALSE
			WHERE id_company IN (SELECT id_company FROM deleted_company)
		)
		SELECT id_company FROM deleted_company
	`;
	return rows.length > 0;
}