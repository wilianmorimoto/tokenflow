import { describe, expect, it } from "vitest";
import {
	DEFAULT_TOKENS,
	TOKEN_KEYS,
	normalizeHex,
	parseFont,
	parseTokens,
	parseTokensLenient,
	sameTokens,
	tokensToForm,
} from "./design-system-tokens";

describe("normalizeHex", () => {
	it("expande HEX curto e converte para minúsculas", () => {
		expect(normalizeHex("#ABC")).toBe("#aabbcc");
		expect(normalizeHex(" #00C8B3 ")).toBe("#00c8b3");
	});

	it("rejeita formatos inválidos", () => {
		for (const value of ["00c8b3", "#00c8b", "#00c8b3ff", "#ggg", "red", ""]) {
			expect(normalizeHex(value)).toBeNull();
		}
	});
});

describe("parseFont", () => {
	it("aceita nomes de fontes do Google Fonts e normaliza espaços", () => {
		expect(parseFont("  Open   Sans ")).toBe("Open Sans");
		expect(parseFont("Roboto")).toBe("Roboto");
	});

	it("rejeita caracteres que poderiam quebrar o CSS ou a URL", () => {
		for (const value of ['Roboto"; }', "Roboto;", "a/b", "<b>", "", 3, null]) {
			expect(parseFont(value)).toBeNull();
		}
	});
});

describe("parseTokens", () => {
	it("aceita o design system inicial", () => {
		const result = parseTokens({ ...DEFAULT_TOKENS });
		expect(result.ok).toBe(true);
	});

	it("aceita números em texto, inclusive com vírgula", () => {
		const result = parseTokens({ ...DEFAULT_TOKENS, fontsize_text: "16,5", radius_default: "8" });
		expect(result.ok && result.tokens.fontsize_text).toBe(16.5);
		expect(result.ok && result.tokens.radius_default).toBe(8);
	});

	it("lista todos os campos inválidos", () => {
		const result = parseTokens({
			...DEFAULT_TOKENS,
			color_brand: "azul",
			fontsize_title: 4,
			height_button: 500,
			title: "   ",
		});
		expect(result.ok).toBe(false);
		if (!result.ok) {
			expect([...result.invalid].sort()).toEqual(["color_brand", "fontsize_title", "height_button", "title"]);
		}
	});

	it("rejeita sombras com url(), var() ou caracteres perigosos", () => {
		for (const shadow of ["0 0 0 url(x)", "var(--x)", "0 0 0 red; background: red", "0 0 0 {red}"]) {
			expect(parseTokens({ ...DEFAULT_TOKENS, shadow_sm: shadow }).ok).toBe(false);
		}
	});

	it("aceita sombras comuns e a palavra none", () => {
		expect(parseTokens({ ...DEFAULT_TOKENS, shadow_lg: "0 10px 30px rgba(0, 0, 0, 0.2)" }).ok).toBe(true);
		expect(parseTokens({ ...DEFAULT_TOKENS, shadow_lg: "none" }).ok).toBe(true);
	});

	it("rejeita campos ausentes", () => {
		expect(parseTokens({}).ok).toBe(false);
	});
});

describe("parseTokensLenient", () => {
	it("mantém o valor anterior nos campos inválidos", () => {
		const previous = { ...DEFAULT_TOKENS, color_brand: "#123456" };
		const { tokens, invalid } = parseTokensLenient({ ...DEFAULT_TOKENS, color_brand: "x", color_text: "#ffffff" }, previous);
		expect(invalid).toEqual(["color_brand"]);
		expect(tokens.color_brand).toBe("#123456");
		expect(tokens.color_text).toBe("#ffffff");
	});
});

describe("sameTokens e tokensToForm", () => {
	it("compara todos os campos", () => {
		expect(sameTokens(DEFAULT_TOKENS, { ...DEFAULT_TOKENS })).toBe(true);
		expect(sameTokens(DEFAULT_TOKENS, { ...DEFAULT_TOKENS, radius_button: 4 })).toBe(false);
	});

	it("converte para texto e volta sem perder valores", () => {
		const form = tokensToForm(DEFAULT_TOKENS);
		expect(Object.keys(form)).toEqual(TOKEN_KEYS);
		const result = parseTokens(form);
		expect(result.ok && sameTokens(result.tokens, DEFAULT_TOKENS)).toBe(true);
	});
});