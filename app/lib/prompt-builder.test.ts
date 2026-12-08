import { describe, expect, it } from "vitest";
import { DEFAULT_TOKENS } from "./design-system-tokens";
import {
	MAX_PROMPT_LENGTH,
	buildSystemPrompt,
	buildTitle,
	buildTokensCss,
	buildUserPrompt,
	createFenceStripper,
	parsePrompt,
	stripCodeFences,
} from "./prompt-builder";

describe("parsePrompt", () => {
	it("remove espaços das pontas", () => {
		expect(parsePrompt("  botão azul \n")).toBe("botão azul");
	});

	it("rejeita valores que não são texto", () => {
		expect(parsePrompt(undefined)).toBeNull();
		expect(parsePrompt(42)).toBeNull();
		expect(parsePrompt({})).toBeNull();
	});

	it("rejeita texto vazio ou só com espaços", () => {
		expect(parsePrompt("")).toBeNull();
		expect(parsePrompt("   \n\t")).toBeNull();
	});

	it("aceita exatamente o limite e rejeita acima dele", () => {
		expect(parsePrompt("a".repeat(MAX_PROMPT_LENGTH))).not.toBeNull();
		expect(parsePrompt("a".repeat(MAX_PROMPT_LENGTH + 1))).toBeNull();
	});
});

describe("buildTokensCss", () => {
	const tokens = { ...DEFAULT_TOKENS, color_brand: "#00c8b3", font_title: "Open Sans", font_text: "Lora" };
	const css = buildTokensCss(tokens);

	it("declara todas as variáveis com os valores do design system", () => {
		expect(css).toContain("--color-brand: #00c8b3;");
		expect(css).toContain('--font-title: "Open Sans", sans-serif;');
		expect(css).toContain("--fontsize-text: 16px;");
		expect(css).toContain("--shadow-sm: none;");
	});

	it("importa as duas fontes do Google Fonts", () => {
		expect(css).toContain("family=Open+Sans&family=Lora");
	});

	it("não repete a família quando título e texto usam a mesma fonte", () => {
		expect(buildTokensCss(DEFAULT_TOKENS).match(/family=Roboto/g)).toHaveLength(1);
	});
});

describe("buildSystemPrompt", () => {
	it("inclui o CSS dos tokens e o título entre aspas", () => {
		const prompt = buildSystemPrompt({ ...DEFAULT_TOKENS, title: 'Marca "X"' });
		expect(prompt).toContain(buildTokensCss({ ...DEFAULT_TOKENS, title: 'Marca "X"' }));
		expect(prompt).toContain('"Marca \\"X\\""');
	});
});

describe("buildTitle", () => {
	it("junta o prompt em uma linha", () => {
		expect(buildTitle("  botão\n  azul   grande ")).toBe("botão azul grande");
	});

	it("corta títulos longos em 80 caracteres com reticências", () => {
		const title = buildTitle("a".repeat(200));
		expect(title).toHaveLength(80);
		expect(title.endsWith("…")).toBe(true);
	});

	it("mantém títulos que cabem no limite", () => {
		const text = "b".repeat(80);
		expect(buildTitle(text)).toBe(text);
	});
});

describe("buildUserPrompt", () => {
	it("na primeira geração envia só o prompt", () => {
		expect(buildUserPrompt("um card")).toBe("um card");
	});

	it("em continuações inclui pedidos anteriores, código atual e novo pedido, nessa ordem", () => {
		const message = buildUserPrompt("deixe maior", { code: "<p>oi</p>", previousPrompts: ["um card", "com botão"] });
		expect(message).toContain("1. um card\n2. com botão");
		expect(message).toContain("<current_component>\n<p>oi</p>\n</current_component>");
		expect(message.indexOf("<previous_requests>")).toBeLessThan(message.indexOf("<current_component>"));
		expect(message.indexOf("<current_component>")).toBeLessThan(message.indexOf("<new_request>\ndeixe maior\n"));
	});

	it("o prompt de sistema explica como tratar o componente atual", () => {
		expect(buildSystemPrompt(DEFAULT_TOKENS)).toContain("<current_component>");
	});
});

describe("stripCodeFences", () => {
	it("remove cerca com linguagem", () => {
		expect(stripCodeFences("```html\n<p>oi</p>\n```")).toBe("<p>oi</p>");
	});

	it("remove cerca sem linguagem e espaços ao redor", () => {
		expect(stripCodeFences("\n```\n<p>oi</p>\n```  \n")).toBe("<p>oi</p>");
	});

	it("não altera código sem cerca", () => {
		expect(stripCodeFences("<style>a{}</style><p>oi</p>")).toBe("<style>a{}</style><p>oi</p>");
	});
});

describe("createFenceStripper", () => {
	function stream(text: string, size: number): string {
		const stripper = createFenceStripper();
		let out = "";
		for (let i = 0; i < text.length; i += size) out += stripper.push(text.slice(i, i + size));
		return out + stripper.flush();
	}

	const samples = [
		"```html\n<style>.fg-a{color:red}</style>\n<p class=\"fg-a\">Olá mundo</p>\n```",
		"<style>.fg-a{color:red}</style>\n<p class=\"fg-a\">Sem cerca nenhuma</p>",
		"```\n<p>curto</p>\n```",
		"<p>a</p>",
	];

	it("produz o mesmo resultado do stripCodeFences em qualquer tamanho de trecho", () => {
		for (const sample of samples) {
			for (const size of [1, 2, 3, 5, 7, 16, 50, 1000]) {
				expect(stream(sample, size)).toBe(stripCodeFences(sample));
			}
		}
	});

	it("preserva espaços no final do trecho", () => {
		expect(stream("<p>um dois </p> <b>três</b>", 4)).toBe("<p>um dois </p> <b>três</b>");
	});

	it("devolve vazio quando nada chegou", () => {
		expect(createFenceStripper().flush()).toBe("");
	});
});