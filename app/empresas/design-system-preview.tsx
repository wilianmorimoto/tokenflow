import type { CSSProperties } from "react";
import type { DesignSystemTokens, TokenKey } from "../lib/design-system-tokens";

export type PreviewKind =
	| "summary"
	| "brand"
	| "fontTitle"
	| "title"
	| "fontText"
	| "text"
	| "button"
	| "controls"
	| "card";

// Componente mostrado quando cada campo está em foco
export const PREVIEW_BY_FIELD: Record<TokenKey, PreviewKind> = {
	title: "summary",
	color_brand: "brand",
	color_text: "text",
	color_button_bg: "button",
	color_button_text: "button",
	font_title: "fontTitle",
	font_text: "fontText",
	fontsize_title: "title",
	fontsize_text: "text",
	padding_vertical: "card",
	padding_horizontal: "card",
	radius_default: "card",
	radius_button: "controls",
	height_button: "controls",
	height_input: "controls",
	shadow_lg: "card",
	shadow_sm: "controls",
};

const CAPTIONS: Record<PreviewKind, string> = {
	summary: "Resumo",
	brand: "Cor primária",
	fontTitle: "Fonte dos títulos",
	title: "Título",
	fontText: "Fonte dos textos",
	text: "Texto",
	button: "Botão",
	controls: "Botão e input",
	card: "Card",
};

const family = (font: string) => `"${font}", sans-serif`;

export function DesignSystemPreview({
	tokens: t,
	kind,
}: {
	tokens: DesignSystemTokens;
	kind: PreviewKind;
}) {
	const title: CSSProperties = {
		fontFamily: family(t.font_title),
		fontSize: t.fontsize_title,
		color: t.color_brand,
		lineHeight: 1.15,
		fontWeight: 400,
		margin: 0,
	};
	const text: CSSProperties = {
		fontFamily: family(t.font_text),
		fontSize: t.fontsize_text,
		color: t.color_text,
		lineHeight: 1.5,
		margin: 0,
	};
	const button: CSSProperties = {
		fontFamily: family(t.font_text),
		fontSize: t.fontsize_text,
		background: t.color_button_bg,
		color: t.color_button_text,
		height: t.height_button,
		borderRadius: t.radius_button,
		boxShadow: t.shadow_sm,
		padding: `0 ${t.padding_horizontal}px`,
		border: 0,
	};
	const input: CSSProperties = {
		fontFamily: family(t.font_text),
		fontSize: t.fontsize_text,
		color: t.color_text,
		height: t.height_input,
		borderRadius: t.radius_button,
		boxShadow: t.shadow_sm,
		padding: `0 ${t.padding_horizontal}px`,
		background: "#ffffff",
		border: "1px solid #cccccc",
		width: "100%",
	};
	const card: CSSProperties = {
		background: "#ffffff",
		padding: `${t.padding_vertical}px ${t.padding_horizontal}px`,
		borderRadius: t.radius_default,
		boxShadow: t.shadow_lg,
		display: "flex",
		flexDirection: "column",
		alignItems: "flex-start",
		gap: 12,
		maxWidth: "100%",
	};

	const aa = (style: CSSProperties, font: string) => (
		<div className="text-center">
			<p style={{ ...style, fontSize: 96, lineHeight: 1 }}>Aa</p>
			<p className="mt-3 text-sm text-[#555555]">{font}</p>
		</div>
	);

	let content;
	switch (kind) {
		case "brand":
			content = (
				<div className="flex items-center gap-5">
					<span
						className="size-20 shrink-0 rounded-full border border-black/10"
						style={{ background: t.color_brand }}
					/>
					<p style={{ ...title, fontSize: 32 }}>Título</p>
				</div>
			);
			break;
		case "fontTitle":
			content = aa(title, t.font_title);
			break;
		case "title":
			content = <p style={title}>Título de exemplo</p>;
			break;
		case "fontText":
			content = aa(text, t.font_text);
			break;
		case "text":
			content = (
				<p style={text}>
					Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor
					incididunt ut labore et dolore magna aliqua.
				</p>
			);
			break;
		case "button":
			content = (
				<button type="button" tabIndex={-1} style={button}>
					Botão
				</button>
			);
			break;
		case "controls":
			content = (
				<div className="flex w-full max-w-xs flex-col gap-3">
					<button type="button" tabIndex={-1} style={button}>
						Botão
					</button>
					<input tabIndex={-1} readOnly placeholder="Input" style={input} />
				</div>
			);
			break;
		case "card":
			content = (
				<div style={card}>
					<p style={title}>Título</p>
					<p style={text}>Texto de exemplo do card.</p>
					<button type="button" tabIndex={-1} style={button}>
						Botão
					</button>
				</div>
			);
			break;
		default:
			content = (
				<div className="flex flex-col items-start gap-3">
					<p style={title}>Título</p>
					<p style={text}>Texto de exemplo do design system.</p>
					<button type="button" tabIndex={-1} style={button}>
						Botão
					</button>
				</div>
			);
	}

	return (
		<div
			aria-hidden
			className="relative flex h-40 items-center justify-center overflow-hidden rounded-[20px] bg-[#f2f2f2] p-6 lg:h-130"
		>
			<span className="absolute left-5 top-4 text-xs uppercase tracking-wide text-[#555555]">
				Pré-visualização · {CAPTIONS[kind]}
			</span>
			<div className="max-h-full max-w-full pt-4">{content}</div>
		</div>
	);
}