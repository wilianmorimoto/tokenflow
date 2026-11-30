"use client";

import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Code, Eye, Monitor, Smartphone, Tablet } from "lucide-react";
import { Button } from "../components/button";
import { CodeViewer } from "../components/code-viewer";
import { MAX_PROMPT_LENGTH } from "../lib/prompt-builder";
import { ComponentPreview } from "./component-preview";
import type { Viewport } from "./component-preview";
import { DesignSystemSelect } from "./design-system-select";
import type { SelectGroup } from "./design-system-select";

type Status = "idle" | "generating" | "error";
type View = "preview" | "code";

const STORAGE_KEY = "frontgen:design-system";

const VIEWPORTS: { id: Viewport; label: string; icon: typeof Monitor; iconClass?: string }[] = [
	{ id: "mobile", label: "Celular", icon: Smartphone },
	{ id: "tablet", label: "Tablet", icon: Tablet, iconClass: "rotate-90" },
	{ id: "desktop", label: "Desktop", icon: Monitor },
];

function errorMessage(status: number, body: { reason?: string } | null): string {
	if (status === 400) return `Descreva o componente em até ${MAX_PROMPT_LENGTH} caracteres.`;
	if (status === 401) return "Sua sessão expirou. Entre novamente.";
	if (status === 404) return "Design system não encontrado. Atualize a página.";
	if (status === 429) return "Você atingiu o limite de 10 gerações por minuto. Aguarde um instante e tente de novo.";
	if (body?.reason === "missing_api_key") return "A chave do Gemini não está configurada no servidor.";
	if (body?.reason === "invalid_api_key") return "A chave do Gemini é inválida ou não tem permissão.";
	if (body?.reason === "overloaded" || body?.reason === "stream_interrupted") {
		return "O Gemini está sobrecarregado agora. Tente novamente em instantes.";
	}
	return "Não foi possível gerar o componente agora. Tente novamente.";
}

const segmentClass = (active: boolean) =>
	`inline-flex h-8 items-center gap-2 rounded-lg px-3 text-sm transition focus-visible:outline-2 focus-visible:outline-mint ${
		active ? "bg-raised text-mint" : "text-white hover:bg-white/10"
	}`;

export function Workspace({ groups }: { groups: SelectGroup[] }) {
	const allIds = groups.flatMap((group) => group.designSystems.map((ds) => ds.id_design_system));
	const [designSystemId, setDesignSystemId] = useState<number | null>(allIds[0] ?? null);
	const [prompt, setPrompt] = useState("");
	const [status, setStatus] = useState<Status>("idle");
	const [error, setError] = useState<string | null>(null);
	// `live` é o código chegando; `result` é o último componente gerado por completo
	const [live, setLive] = useState("");
	const [result, setResult] = useState("");
	const [view, setView] = useState<View>("preview");
	const [viewport, setViewport] = useState<Viewport>("desktop");
	const abortRef = useRef<AbortController | null>(null);

	const generating = status === "generating";

	// Recupera o último design system usado, se ele ainda existir
	useEffect(() => {
		try {
			const saved = Number(localStorage.getItem(STORAGE_KEY));
			if (allIds.includes(saved)) setDesignSystemId(saved);
		} catch {
			// sem acesso ao armazenamento do navegador
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	function chooseDesignSystem(id: number) {
		setDesignSystemId(id);
		try {
			localStorage.setItem(STORAGE_KEY, String(id));
		} catch {
			// sem acesso ao armazenamento do navegador
		}
	}

	async function generate() {
		if (designSystemId === null || prompt.trim() === "" || generating) return;

		const controller = new AbortController();
		abortRef.current = controller;
		setStatus("generating");
		setError(null);
		setLive("");
		setView("code");

		try {
			const response = await fetch("/api/generate", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ id_design_system: designSystemId, prompt }),
				signal: controller.signal,
			});

			if (!response.ok || !response.body) {
				const body = await response.json().catch(() => null);
				setError(errorMessage(response.status, body));
				setStatus("error");
				setView(result ? "preview" : "code");
				return;
			}

			const reader = response.body.getReader();
			const decoder = new TextDecoder();
			let text = "";
			for (;;) {
				const { done, value } = await reader.read();
				if (done) break;
				text += decoder.decode(value, { stream: true });
				setLive(text);
			}
			text += decoder.decode();

			setResult(text);
			setLive("");
			setStatus("idle");
			setView("preview");
		} catch {
			setLive("");
			setView(result ? "preview" : "code");
			if (controller.signal.aborted) {
				setStatus("idle");
				return;
			}
			setError("A geração foi interrompida. Tente novamente.");
			setStatus("error");
		}
	}

	function stop() {
		abortRef.current?.abort();
	}

	function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
		if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
			event.preventDefault();
			void generate();
		}
	}

	const shownCode = generating ? live : result;

	return (
		<div className="grid min-h-dvh grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(70dvh,1fr)] lg:h-dvh lg:min-h-0 lg:grid-cols-2 lg:grid-rows-1">
			<div className="flex flex-col justify-end p-5">
				<div className="flex flex-col gap-4 rounded-[20px] bg-panel p-5">
					<DesignSystemSelect
						groups={groups}
						value={designSystemId}
						onChange={chooseDesignSystem}
						disabled={generating}
					/>

					<div>
						<label htmlFor="prompt" className="sr-only">
							Descrição do componente
						</label>
						<textarea
							id="prompt"
							value={prompt}
							onChange={(event) => setPrompt(event.target.value)}
							onKeyDown={handleKeyDown}
							placeholder="O que você quer construir hoje?"
							maxLength={MAX_PROMPT_LENGTH}
							rows={5}
							className="w-full resize-none rounded-[14px] bg-raised p-4 text-[15px] outline-none placeholder:text-[#9a9a9a] focus-visible:outline-2 focus-visible:outline-mint"
						/>
						<p className="mt-1 text-right text-xs text-subtle">
							{prompt.length}/{MAX_PROMPT_LENGTH}
						</p>
					</div>

					{generating ? (
						<Button variant="secondary" onClick={stop}>
							Parar
						</Button>
					) : (
						<Button onClick={generate} disabled={designSystemId === null || prompt.trim() === ""}>
							Gerar componente
						</Button>
					)}

					<div aria-live="polite" className="min-h-5 text-sm">
						{generating && <p className="text-subtle">Gerando…</p>}
						{error && (
							<p role="alert" className="text-danger">
								{error}
							</p>
						)}
					</div>
				</div>
			</div>

			<section aria-label="Resultado" className="flex min-h-0 flex-col bg-panel">
				<div className="flex items-center justify-between gap-2 px-3 py-2">
					<div className="flex gap-1" role="group" aria-label="Largura do preview">
						{view === "preview" &&
							VIEWPORTS.map(({ id, label, icon: Icon, iconClass }) => (
								<button
									key={id}
									type="button"
									aria-label={label}
									title={label}
									aria-pressed={viewport === id}
									onClick={() => setViewport(id)}
									className={`grid size-8 place-items-center rounded-lg transition focus-visible:outline-2 focus-visible:outline-mint ${
										viewport === id ? "bg-raised text-mint" : "text-white hover:bg-white/10"
									}`}
								>
									<Icon aria-hidden className={`size-4 ${iconClass ?? ""}`} />
								</button>
							))}
					</div>
					<div className="flex gap-1" role="group" aria-label="Modo de exibição">
						<button
							type="button"
							aria-pressed={view === "preview"}
							onClick={() => setView("preview")}
							className={segmentClass(view === "preview")}
						>
							<Eye aria-hidden className="size-4" />
							Preview
						</button>
						<button
							type="button"
							aria-pressed={view === "code"}
							onClick={() => setView("code")}
							className={segmentClass(view === "code")}
						>
							<Code aria-hidden className="size-4" />
							Código
						</button>
					</div>
				</div>

				<div className="min-h-0 flex-1">
					{shownCode === "" && !generating ? (
						<div className="grid h-full place-items-center bg-[#f2f2f2] p-6 text-center text-[#555555]">
							O componente gerado aparece aqui.
						</div>
					) : view === "preview" ? (
						<ComponentPreview code={result} viewport={viewport} />
					) : (
						<CodeViewer code={shownCode} streaming={generating} />
					)}
				</div>
			</section>
		</div>
	);
}