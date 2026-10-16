"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "../components/modal";
import type { Company } from "../lib/companies";
import {
	DEFAULT_TOKENS,
	parseFont,
	parseTokensLenient,
	sameTokens,
	tokensToForm,
} from "../lib/design-system-tokens";
import type {
	DesignSystem,
	DesignSystemTokens,
	FormValues,
	TokenKey,
} from "../lib/design-system-tokens";
import { ColorField, FontField, NumberField, ShadowField, TextField } from "./design-system-fields";
import { DesignSystemPreview, PREVIEW_BY_FIELD } from "./design-system-preview";

type Status = "idle" | "saving" | "saved" | "error";

const SAVE_DELAY = 700;
const RETRY_DELAY = 4000;

type Props = {
	company: Company;
	designSystem: DesignSystem | null;
	onClose: () => void;
};

function useDebounced<T>(value: T, delay: number): T {
	const [debounced, setDebounced] = useState(value);
	useEffect(() => {
		const timer = setTimeout(() => setDebounced(value), delay);
		return () => clearTimeout(timer);
	}, [value, delay]);
	return debounced;
}

// Carrega a fonte do Google Fonts para o preview (só o peso regular, que toda família tem)
function useGoogleFonts(fonts: string[]) {
	const key = fonts.join("|");
	useEffect(() => {
		for (const font of key.split("|")) {
			if (!parseFont(font)) continue;
			const id = `gf-${font.replace(/\s+/g, "-")}`;
			if (document.getElementById(id)) continue;
			const link = document.createElement("link");
			link.id = id;
			link.rel = "stylesheet";
			link.href = `https://fonts.googleapis.com/css2?family=${font.replace(/ /g, "+")}&display=swap`;
			document.head.appendChild(link);
		}
	}, [key]);
}

function Section({ title, children }: { title: string; children: ReactNode }) {
	return (
		<div
			role="group"
			aria-label={title}
			className="grid gap-2 border-t border-field/60 pt-1.5 sm:grid-cols-[140px_minmax(0,1fr)] sm:gap-4"
		>
			<h3 className="text-[15px] leading-tight sm:pt-5">{title}</h3>
			{children}
		</div>
	);
}

export function DesignSystemModal({ company, designSystem, onClose }: Props) {
	const router = useRouter();
	const [form, setForm] = useState<FormValues>(() =>
		tokensToForm(designSystem ?? DEFAULT_TOKENS),
	);
	const [focused, setFocused] = useState<TokenKey>("title");
	const [status, setStatus] = useState<Status>("idle");

	const formRef = useRef(form);
	const idRef = useRef<number | null>(designSystem?.id_design_system ?? null);
	const savedRef = useRef<DesignSystemTokens>(designSystem ?? DEFAULT_TOKENS);
	const dirtyRef = useRef(false);
	const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
	const chainRef = useRef<Promise<void>>(Promise.resolve());

	const { tokens, invalid } = useMemo(() => parseTokensLenient(form), [form]);
	const invalidSet = new Set(invalid);

	const fontTitle = useDebounced(tokens.font_title, 400);
	const fontText = useDebounced(tokens.font_text, 400);
	useGoogleFonts([fontTitle, fontText]);

	function clearTimer() {
		if (timerRef.current) clearTimeout(timerRef.current);
		timerRef.current = null;
	}

	// As gravações são enfileiradas e sempre usam o valor mais recente do formulário.
	// Campos inválidos mantêm o último valor salvo.
	const save = useCallback(
		(keepalive = false): Promise<void> => {
			chainRef.current = chainRef.current.then(async () => {
				if (!dirtyRef.current) return;

				const { tokens: next } = parseTokensLenient(formRef.current, savedRef.current);
				dirtyRef.current = false;
				if (sameTokens(next, savedRef.current)) {
					setStatus(idRef.current === null ? "idle" : "saved");
					return;
				}

				const isNew = idRef.current === null;
				setStatus("saving");
				try {
					const response = await fetch("/api/design-systems", {
						method: isNew ? "POST" : "PUT",
						headers: { "Content-Type": "application/json" },
						body: JSON.stringify(
							isNew
								? { id_company: company.id_company, ...next }
								: { id_design_system: idRef.current, ...next },
						),
						keepalive,
					});

					if (!response.ok) {
						// Erros 4xx não se resolvem sozinhos, então não há nova tentativa
						setStatus("error");
						if (response.status >= 500) throw new Error("server");
						return;
					}

					if (isNew) {
						const data = await response.json();
						idRef.current = data.design_system.id_design_system;
					}
					savedRef.current = next;
					setStatus(dirtyRef.current ? "saving" : "saved");
				} catch {
					dirtyRef.current = true;
					setStatus("error");
					timerRef.current = setTimeout(() => void save(), RETRY_DELAY);
				}
			});
			return chainRef.current;
		},
		[company.id_company],
	);

	function update(key: TokenKey, value: string) {
		const next = { ...formRef.current, [key]: value };
		formRef.current = next;
		setForm(next);
		dirtyRef.current = true;

		clearTimer();
		timerRef.current = setTimeout(() => void save(), SAVE_DELAY);
	}

	// Ao fechar a aba ou a página, grava o que ainda estiver pendente
	useEffect(() => {
		function flush() {
			if (!dirtyRef.current) return;
			clearTimer();
			void save(true);
		}
		function flushWhenHidden() {
			if (document.visibilityState === "hidden") flush();
		}

		window.addEventListener("pagehide", flush);
		document.addEventListener("visibilitychange", flushWhenHidden);
		return () => {
			window.removeEventListener("pagehide", flush);
			document.removeEventListener("visibilitychange", flushWhenHidden);
			flush();
		};
	}, [save]);

	function handleClose() {
		clearTimer();
		const pending = save(true);
		onClose();
		pending.finally(() => router.refresh());
	}

	function field(key: TokenKey) {
		return {
			value: form[key],
			onChange: (value: string) => update(key, value),
			onFocus: () => setFocused(key),
			invalid: invalidSet.has(key),
		};
	}

	let statusText = "Salvamento automático";
	if (invalid.length > 0) statusText = "Campos em vermelho não serão salvos";
	else if (status === "saving") statusText = "Salvando…";
	else if (status === "saved") statusText = "Salvo automaticamente";
	else if (status === "error") statusText = "Não foi possível salvar";

	return (
		<Modal
			title={company.name}
			onClose={handleClose}
			size="wide"
			headerExtra={
				<span
					role="status"
					className={invalid.length > 0 || status === "error" ? "text-danger" : ""}
				>
					{statusText}
				</span>
			}
		>
			<div className="mt-3 grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-6">
				<div className="sticky top-0 z-10 bg-canvas pb-1 lg:order-2 lg:self-start">
					<DesignSystemPreview tokens={tokens} kind={PREVIEW_BY_FIELD[focused]} />
				</div>

				<div className="flex flex-col gap-2 lg:order-1">
					<Section title="Design system">
						<TextField label="Título" {...field("title")} />
					</Section>

					<Section title="Cores">
						<div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
							<ColorField label="Primária" {...field("color_brand")} />
							<ColorField label="Texto" {...field("color_text")} />
							<ColorField label="Fundo dos botões" {...field("color_button_bg")} />
							<ColorField label="Texto dos botões" {...field("color_button_text")} />
						</div>
					</Section>

					<Section title="Fonte">
						<div className="grid grid-cols-2 gap-3">
							<FontField label="Títulos" {...field("font_title")} />
							<FontField label="Textos" {...field("font_text")} />
						</div>
					</Section>

					<Section title="Tamanho da fonte">
						<div className="grid grid-cols-2 gap-3">
							<NumberField label="Títulos" {...field("fontsize_title")} />
							<NumberField label="Textos" {...field("fontsize_text")} />
						</div>
					</Section>

					<Section title="Espaçamento">
						<div className="grid grid-cols-2 gap-3">
							<NumberField label="Vertical" {...field("padding_vertical")} />
							<NumberField label="Horizontal" {...field("padding_horizontal")} />
						</div>
					</Section>

					<Section title="Arredondamento da borda">
						<div className="grid grid-cols-2 gap-3">
							<NumberField label="Geral" {...field("radius_default")} />
							<NumberField label="Botões/Inputs" {...field("radius_button")} />
						</div>
					</Section>

					<Section title="Altura">
						<div className="grid grid-cols-2 gap-3">
							<NumberField label="Botões" {...field("height_button")} />
							<NumberField label="Inputs" {...field("height_input")} />
						</div>
					</Section>

					<Section title="Sombra">
						<div className="grid grid-cols-2 gap-3">
							<ShadowField label="Grande" {...field("shadow_lg")} />
							<ShadowField label="Pequena" {...field("shadow_sm")} />
						</div>
					</Section>

					<p className="text-xs text-subtle">
						Todas as medidas estão em px. As alterações são salvas automaticamente.
					</p>
				</div>
			</div>
		</Modal>
	);
}