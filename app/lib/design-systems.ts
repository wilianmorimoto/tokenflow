import { sql } from "./db";
import type { DesignSystem, DesignSystemTokens } from "./design-system-tokens";

export function parseDesignSystemId(value: unknown): number | null {
	return typeof value === "number" && Number.isInteger(value) && value > 0
		? value
		: null;
}

// Lista os design systems de todas as empresas do usuário
export async function listUserDesignSystems(userId: string): Promise<DesignSystem[]> {
	const rows = await sql`
		SELECT ds.id_design_system, ds.id_company, ds.title,
			ds.color_brand, ds.color_text, ds.color_button_bg, ds.color_button_text,
			ds.font_title, ds.font_text, ds.fontsize_title, ds.fontsize_text,
			ds.padding_vertical, ds.padding_horizontal, ds.radius_default, ds.radius_button,
			ds.height_button, ds.height_input, ds.shadow_lg, ds.shadow_sm
		FROM design_systems ds
		JOIN companies c ON c.id_company = ds.id_company
		JOIN user_companies uc ON uc.id_company = c.id_company
		WHERE uc.id_user = ${userId}
			AND c.enabled = TRUE
			AND ds.enabled = TRUE
		ORDER BY ds.title, ds.id_design_system
	`;
	return rows as DesignSystem[];
}

// Busca um design system só se ele pertencer a uma empresa do usuário
export async function getUserDesignSystem(
	userId: string,
	idDesignSystem: number,
): Promise<DesignSystem | null> {
	const rows = await sql`
		SELECT ds.id_design_system, ds.id_company, ds.title,
			ds.color_brand, ds.color_text, ds.color_button_bg, ds.color_button_text,
			ds.font_title, ds.font_text, ds.fontsize_title, ds.fontsize_text,
			ds.padding_vertical, ds.padding_horizontal, ds.radius_default, ds.radius_button,
			ds.height_button, ds.height_input, ds.shadow_lg, ds.shadow_sm
		FROM design_systems ds
		JOIN companies c ON c.id_company = ds.id_company
		JOIN user_companies uc ON uc.id_company = c.id_company
		WHERE ds.id_design_system = ${idDesignSystem}
			AND uc.id_user = ${userId}
			AND c.enabled = TRUE
			AND ds.enabled = TRUE
	`;
	return (rows[0] as DesignSystem | undefined) ?? null;
}

// Só cria se a empresa existir e pertencer ao usuário
export async function createDesignSystem(
	userId: string,
	idCompany: number,
	t: DesignSystemTokens,
): Promise<DesignSystem | null> {
	const rows = await sql`
		INSERT INTO design_systems (
			id_company, title,
			color_brand, color_text, color_button_bg, color_button_text,
			font_title, font_text, fontsize_title, fontsize_text,
			padding_vertical, padding_horizontal, radius_default, radius_button,
			height_button, height_input, shadow_lg, shadow_sm
		)
		SELECT c.id_company, ${t.title}::text,
			${t.color_brand}::text, ${t.color_text}::text, ${t.color_button_bg}::text, ${t.color_button_text}::text,
			${t.font_title}::text, ${t.font_text}::text, ${t.fontsize_title}::float8, ${t.fontsize_text}::float8,
			${t.padding_vertical}::float8, ${t.padding_horizontal}::float8, ${t.radius_default}::float8, ${t.radius_button}::float8,
			${t.height_button}::float8, ${t.height_input}::float8, ${t.shadow_lg}::text, ${t.shadow_sm}::text
		FROM companies c
		WHERE c.id_company = ${idCompany}
			AND c.enabled = TRUE
			AND c.id_company IN (SELECT id_company FROM user_companies WHERE id_user = ${userId})
		RETURNING id_design_system, id_company, title,
			color_brand, color_text, color_button_bg, color_button_text,
			font_title, font_text, fontsize_title, fontsize_text,
			padding_vertical, padding_horizontal, radius_default, radius_button,
			height_button, height_input, shadow_lg, shadow_sm
	`;
	return (rows[0] as DesignSystem | undefined) ?? null;
}

export async function updateDesignSystem(
	userId: string,
	idDesignSystem: number,
	t: DesignSystemTokens,
): Promise<DesignSystem | null> {
	const rows = await sql`
		UPDATE design_systems
		SET title = ${t.title},
			color_brand = ${t.color_brand},
			color_text = ${t.color_text},
			color_button_bg = ${t.color_button_bg},
			color_button_text = ${t.color_button_text},
			font_title = ${t.font_title},
			font_text = ${t.font_text},
			fontsize_title = ${t.fontsize_title},
			fontsize_text = ${t.fontsize_text},
			padding_vertical = ${t.padding_vertical},
			padding_horizontal = ${t.padding_horizontal},
			radius_default = ${t.radius_default},
			radius_button = ${t.radius_button},
			height_button = ${t.height_button},
			height_input = ${t.height_input},
			shadow_lg = ${t.shadow_lg},
			shadow_sm = ${t.shadow_sm}
		WHERE id_design_system = ${idDesignSystem}
			AND enabled = TRUE
			AND id_company IN (
				SELECT c.id_company
				FROM companies c
				JOIN user_companies uc ON uc.id_company = c.id_company
				WHERE uc.id_user = ${userId} AND c.enabled = TRUE
			)
		RETURNING id_design_system, id_company, title,
			color_brand, color_text, color_button_bg, color_button_text,
			font_title, font_text, fontsize_title, fontsize_text,
			padding_vertical, padding_horizontal, radius_default, radius_button,
			height_button, height_input, shadow_lg, shadow_sm
	`;
	return (rows[0] as DesignSystem | undefined) ?? null;
}

// Exclusão lógica (enabled = FALSE)
export async function deleteDesignSystem(
	userId: string,
	idDesignSystem: number,
): Promise<boolean> {
	const rows = await sql`
		UPDATE design_systems
		SET enabled = FALSE
		WHERE id_design_system = ${idDesignSystem}
			AND enabled = TRUE
			AND id_company IN (
				SELECT c.id_company
				FROM companies c
				JOIN user_companies uc ON uc.id_company = c.id_company
				WHERE uc.id_user = ${userId} AND c.enabled = TRUE
			)
		RETURNING id_design_system
	`;
	return rows.length > 0;
}