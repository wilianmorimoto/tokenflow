import type { DesignSystemTokens } from "./design-system-tokens";

export const MAX_PROMPT_LENGTH = 2000;
// Máximo de prompts (alterações) em uma mesma conversa
export const MAX_TURNS = 20;
const MAX_TITLE_LENGTH = 80;

export function parsePrompt(value: unknown): string | null {
	if (typeof value !== "string") return null;
	const prompt = value.trim();
	return prompt.length > 0 && prompt.length <= MAX_PROMPT_LENGTH ? prompt : null;
}

// Título da conversa: o primeiro prompt em uma linha, cortado no limite
export function buildTitle(prompt: string): string {
	const oneLine = prompt.replace(/\s+/g, " ").trim();
	return oneLine.length > MAX_TITLE_LENGTH ? `${oneLine.slice(0, MAX_TITLE_LENGTH - 1).trimEnd()}…` : oneLine;
}

export type ConversationContext = {
	code: string;
	previousPrompts: string[];
};

// Mensagem enviada ao modelo; em continuações inclui o código atual e os pedidos anteriores
export function buildUserPrompt(prompt: string, context?: ConversationContext): string {
	if (!context) return prompt;

	const previous = context.previousPrompts.map((item, index) => `${index + 1}. ${item}`).join("\n");
	return [
		"<previous_requests>",
		previous,
		"</previous_requests>",
		"",
		"<current_component>",
		context.code,
		"</current_component>",
		"",
		"<new_request>",
		prompt,
		"</new_request>",
	].join("\n");
}

function fontsImport(t: DesignSystemTokens): string {
	const families = [...new Set([t.font_title, t.font_text])]
		.map((font) => `family=${font.replace(/ /g, "+")}`)
		.join("&");
	return `@import url("https://fonts.googleapis.com/css2?${families}&display=swap");`;
}

// Trecho de CSS que o componente gerado deve começar usando, com os tokens exatos
export function buildTokensCss(t: DesignSystemTokens): string {
	return [
		fontsImport(t),
		":root {",
		`\t--color-brand: ${t.color_brand};`,
		`\t--color-text: ${t.color_text};`,
		`\t--color-button-bg: ${t.color_button_bg};`,
		`\t--color-button-text: ${t.color_button_text};`,
		`\t--font-title: "${t.font_title}", sans-serif;`,
		`\t--font-text: "${t.font_text}", sans-serif;`,
		`\t--fontsize-title: ${t.fontsize_title}px;`,
		`\t--fontsize-text: ${t.fontsize_text}px;`,
		`\t--padding-vertical: ${t.padding_vertical}px;`,
		`\t--padding-horizontal: ${t.padding_horizontal}px;`,
		`\t--radius-default: ${t.radius_default}px;`,
		`\t--radius-button: ${t.radius_button}px;`,
		`\t--height-button: ${t.height_button}px;`,
		`\t--height-input: ${t.height_input}px;`,
		`\t--shadow-lg: ${t.shadow_lg};`,
		`\t--shadow-sm: ${t.shadow_sm};`,
		"}",
	].join("\n");
}

export function buildSystemPrompt(t: DesignSystemTokens): string {
	return `You are a front-end component generator. You turn the user's description into one self-contained HTML snippet (markup plus a single <style> block) that follows the design system below.

Design system ${JSON.stringify(t.title)}. These tokens are the only source of visual styling. The <style> block must start with exactly this CSS, unchanged:

${buildTokensCss(t)}

How to use the tokens:
- Colors: use only var(--color-brand), var(--color-text), var(--color-button-bg) and var(--color-button-text), plus white, transparent or tints of those colors. Do not introduce other colors.
- Typography: headings use font-family var(--font-title) and font-size var(--fontsize-title) (scale smaller headings down proportionally); body text uses var(--font-text) and var(--fontsize-text). Headings use var(--color-brand) and body text uses var(--color-text).
- Buttons: height var(--height-button), border-radius var(--radius-button), background var(--color-button-bg), color var(--color-button-text), box-shadow var(--shadow-sm), horizontal padding var(--padding-horizontal).
- Inputs and selects: height var(--height-input), border-radius var(--radius-button), box-shadow var(--shadow-sm).
- Cards, panels and containers: padding var(--padding-vertical) var(--padding-horizontal), border-radius var(--radius-default), box-shadow var(--shadow-lg).

Output rules:
- Reply with the code only: no markdown fences, no explanations, no comments about the tokens. The first characters of your reply must be "<style>".
- Use semantic, accessible HTML: labels for inputs, alt text, readable contrast, visible focus styles. Make the layout responsive.
- Prefix every class name with "fg-" so it cannot collide with other styles.
- Use no JavaScript: no <script>, no inline event handlers. Do not load external resources other than the Google Fonts @import above. Do not use remote images; use CSS or inline SVG instead.
- Write all visible text in the same language as the user's request.
- If the message contains a <current_component> block, the user is refining that component: apply the <new_request> to it, keep everything the request does not change, and reply with the complete updated component, not a diff. <previous_requests> only gives context about what was asked before.
- If the request is not about a user interface component, output a minimal component with one paragraph, written in the user's language, saying that only UI components can be generated.`;
}

// Remove a cerca de markdown (\`\`\`html ... \`\`\`) que o modelo às vezes adiciona
export function stripCodeFences(text: string): string {
	return text
		.trim()
		.replace(/^```[a-zA-Z]*[ \t]*\r?\n/, "")
		.replace(/\r?\n?```[ \t]*$/, "")
		.trim();
}

// Versão incremental de stripCodeFences para o streaming: segura o final do texto
// até saber se é uma cerca de fechamento
export function createFenceStripper() {
	const HOLD = 16;
	let started = false;
	let buffer = "";

	function emit(final: boolean): string {
		if (!started) {
			const newline = buffer.indexOf("\n");
			const trimmed = buffer.trimStart();
			if (!final && newline === -1 && trimmed.length < 12) return "";
			buffer = trimmed.startsWith("```") && newline !== -1 ? buffer.slice(newline + 1) : trimmed;
			started = true;
		}
		if (final) {
			const rest = stripCodeFences(buffer);
			buffer = "";
			return rest;
		}
		if (buffer.length <= HOLD) return "";
		const out = buffer.slice(0, buffer.length - HOLD);
		buffer = buffer.slice(buffer.length - HOLD);
		return out;
	}

	return {
		push(chunk: string): string {
			buffer += chunk;
			return emit(false);
		},
		flush(): string {
			return emit(true);
		},
	};
}