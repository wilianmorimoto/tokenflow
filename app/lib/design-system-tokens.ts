export type DesignSystemTokens = {
	title: string;
	color_brand: string;
	color_text: string;
	color_button_bg: string;
	color_button_text: string;
	font_title: string;
	font_text: string;
	fontsize_title: number;
	fontsize_text: number;
	padding_vertical: number;
	padding_horizontal: number;
	radius_default: number;
	radius_button: number;
	height_button: number;
	height_input: number;
	shadow_lg: string;
	shadow_sm: string;
};

export type TokenKey = keyof DesignSystemTokens;

export type DesignSystem = DesignSystemTokens & {
	id_design_system: number;
	id_company: number;
};

// Valores dos campos como digitados no formulário
export type FormValues = Record<TokenKey, string>;

export const TOKEN_KEYS: TokenKey[] = [
	"title",
	"color_brand",
	"color_text",
	"color_button_bg",
	"color_button_text",
	"font_title",
	"font_text",
	"fontsize_title",
	"fontsize_text",
	"padding_vertical",
	"padding_horizontal",
	"radius_default",
	"radius_button",
	"height_button",
	"height_input",
	"shadow_lg",
	"shadow_sm",
];

// Design system inicial, sem estilo
export const DEFAULT_TOKENS: DesignSystemTokens = {
	title: "Novo design system",
	color_brand: "#000000",
	color_text: "#222222",
	color_button_bg: "#dddddd",
	color_button_text: "#000000",
	font_title: "Roboto",
	font_text: "Roboto",
	fontsize_title: 32,
	fontsize_text: 16,
	padding_vertical: 16,
	padding_horizontal: 16,
	radius_default: 0,
	radius_button: 0,
	height_button: 40,
	height_input: 40,
	shadow_lg: "none",
	shadow_sm: "none",
};

export const FONT_SUGGESTIONS = [
	"Roboto",
	"Open Sans",
	"Inter",
	"Montserrat",
	"Poppins",
	"Lato",
	"Nunito",
	"Raleway",
	"DM Sans",
	"Work Sans",
	"Rubik",
	"Source Sans 3",
	"Mulish",
	"Manrope",
	"Ubuntu",
	"Oswald",
	"Fira Sans",
	"Playfair Display",
	"Merriweather",
	"Lora",
];

export const SHADOW_PRESETS = [
	{ id: "none", label: "Nenhuma", value: "none" },
	{ id: "soft", label: "Suave", value: "0 2px 8px rgba(0, 0, 0, 0.1)" },
	{ id: "medium", label: "Média", value: "0 5px 15px rgba(0, 0, 0, 0.2)" },
	{ id: "strong", label: "Forte", value: "0 10px 30px rgba(0, 0, 0, 0.3)" },
];

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const DECIMAL = /^\d+(?:[.,]\d+)?$/;
const FONT = /^[A-Za-z0-9][A-Za-z0-9 -]{0,98}$/;
const SHADOW = /^[a-zA-Z0-9\s.,#()%+-]+$/;

// Retorna o HEX com 6 dígitos em minúsculas, ou null se for inválido
export function normalizeHex(value: string): string | null {
	const hex = value.trim().toLowerCase();
	if (!HEX.test(hex)) return null;
	if (hex.length === 7) return hex;
	return `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`;
}

export function parseFont(value: unknown): string | null {
	if (typeof value !== "string") return null;
	const font = value.trim().replace(/\s+/g, " ");
	return FONT.test(font) ? font : null;
}

function parseTitle(value: unknown): string | null {
	if (typeof value !== "string") return null;
	const title = value.trim();
	return title.length > 0 && title.length <= 255 ? title : null;
}

function parseColor(value: unknown): string | null {
	return typeof value === "string" ? normalizeHex(value) : null;
}

function numberParser(min: number, max: number) {
	return (value: unknown): number | null => {
		let number: number;
		if (typeof value === "number") {
			number = value;
		} else if (typeof value === "string" && DECIMAL.test(value.trim())) {
			number = Number(value.trim().replace(",", "."));
		} else {
			return null;
		}
		return Number.isFinite(number) && number >= min && number <= max ? number : null;
	};
}

// A sombra é injetada em CSS, então só aceita caracteres de valores de box-shadow
function parseShadow(value: unknown): string | null {
	if (typeof value !== "string") return null;
	const shadow = value.trim().replace(/\s+/g, " ");
	if (shadow.length === 0 || shadow.length > 200) return null;
	if (!SHADOW.test(shadow) || /url\(|var\(|expression/i.test(shadow)) return null;
	if (typeof CSS !== "undefined" && typeof CSS.supports === "function") {
		if (!CSS.supports("box-shadow", shadow)) return null;
	}
	return shadow;
}

const fontSize = numberParser(8, 200);
const spacing = numberParser(0, 200);
const height = numberParser(16, 200);

const PARSERS: Record<TokenKey, (value: unknown) => string | number | null> = {
	title: parseTitle,
	color_brand: parseColor,
	color_text: parseColor,
	color_button_bg: parseColor,
	color_button_text: parseColor,
	font_title: parseFont,
	font_text: parseFont,
	fontsize_title: fontSize,
	fontsize_text: fontSize,
	padding_vertical: spacing,
	padding_horizontal: spacing,
	radius_default: spacing,
	radius_button: spacing,
	height_button: height,
	height_input: height,
	shadow_lg: parseShadow,
	shadow_sm: parseShadow,
};

// Campos inválidos são substituídos pelo valor de `fallback` e listados em `invalid`
export function parseTokensLenient(
	input: Record<string, unknown>,
	fallback: DesignSystemTokens = DEFAULT_TOKENS,
): { tokens: DesignSystemTokens; invalid: TokenKey[] } {
	const tokens: Record<string, string | number> = {};
	const invalid: TokenKey[] = [];

	for (const key of TOKEN_KEYS) {
		const value = PARSERS[key](input[key]);
		if (value === null) {
			invalid.push(key);
			tokens[key] = fallback[key];
		} else {
			tokens[key] = value;
		}
	}

	return { tokens: tokens as DesignSystemTokens, invalid };
}

export function parseTokens(
	input: Record<string, unknown>,
): { ok: true; tokens: DesignSystemTokens } | { ok: false; invalid: TokenKey[] } {
	const { tokens, invalid } = parseTokensLenient(input);
	return invalid.length > 0 ? { ok: false, invalid } : { ok: true, tokens };
}

export function sameTokens(a: DesignSystemTokens, b: DesignSystemTokens): boolean {
	return TOKEN_KEYS.every((key) => a[key] === b[key]);
}

export function tokensToForm(tokens: DesignSystemTokens): FormValues {
	const form = {} as FormValues;
	for (const key of TOKEN_KEYS) form[key] = String(tokens[key]);
	return form;
}