"use client";

import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { Code, Eye, Monitor, Plus, Smartphone, Tablet, Undo2 } from "lucide-react";
import { Button } from "../components/button";
import { CodeViewer } from "../components/code-viewer";
import { MAX_PROMPT_LENGTH, MAX_TURNS } from "../lib/prompt-builder";
import { ComponentPreview } from "./component-preview";
import type { Viewport } from "./component-preview";
import { DesignSystemSelect } from "./design-system-select";
import type { SelectGroup } from "./design-system-select";

type Status = "idle" | "generating" | "error";
type View = "preview" | "code";

const STORAGE_KEY = "frontgen:design-system";

export type InitialConversation = {
	id_conversation: number;
	id_design_system: number;
	code: string;
	prompts: string[];
};

const VIEWPORTS: { id: Viewport; label: string; icon: typeof Monitor; iconClass?: string }[] = [
	{ id: "mobile", label: "Celular", icon: Smartphone },
	{ id: "tablet", label: "Tablet", icon: Tablet, iconClass: "rotate-90" },
	{ id: "desktop", label: "Desktop", icon: Monitor },
];

function errorMessage(status: number, body: { reason?: string } | null): string {
	if (status === 400) return `Descreva o componente em até ${MAX_PROMPT_LENGTH} caracteres.`;
	if (status === 401) return "Sua sessão expirou. Entre novamente.";
	if (status === 404) return "Conversa ou design system não encontrado. Atualize a página.";
	if (status === 409) return `Esta conversa atingiu o limite de ${MAX_TURNS} alterações. Inicie uma nova conversa.`;
	if (status === 429) return "Você atingiu o limite de 10 gerações por minuto. Aguarde um instante e tente de novo.";
	if (body?.reason === "missing_api_key") return "A chave do Gemini não está configurada no servidor.";
	if (body?.reason === "invalid_api_key") return "A chave do Gemini é inválida ou não tem permissão.";
	if (body?.reason === "overloaded" || body?.reason === "stream_interrupted") {
		return "O Gemini está sobrecarregado agora. Tente novamente em instantes.";
	}
	return "Não foi possível gerar o componente agora. Tente novamente.";
}

const toolbarButton =
	"inline-flex h-8 items-center gap-2 rounded-lg px-3 text-sm transition focus-visible:outline-2 focus-visible:outline-mint disabled:cursor-not-allowed disabled:opacity-40";

const segmentClass = (active: boolean) =>
	`inline-flex h-8 items-center gap-2 rounded-lg px-3 text-sm transition focus-visible:outline-2 focus-visible:outline-mint ${
		active ? "bg-raised text-mint" : "text-white hover:bg-white/10"
	}`;

export function Workspace({ groups, initial }: { groups: SelectGroup[]; initial?: InitialConversation }) {
	const allIds = groups.flatMap((group) => group.designSystems.map((ds) => ds.id_design_system));
	const [conversationId, setConversationId] = useState<number | null>(initial?.id_conversation ?? null);
	const [designSystemId, setDesignSystemId] = useState<number | null>(initial?.id_design_system ?? allIds[0] ?? null);
	const [prompts, setPrompts] = useState<string[]>(initial?.prompts ?? []);
	const [prompt, setPrompt] = useState("");
	const [pending, setPending] = useState<string | null>(null);
	const [status, setStatus] = useState<Status>("idle");
	const [error, setError] = useState<string | null>(null);
	// `live` é o código chegando; `result` é o último componente gerado por completo
	const [live, setLive] = useState("");
	const [result, setResult] = useState(initial?.code ?? "");
	const [view, setView] = useState<View>("preview");
	const [viewport, setViewport] = useState<Viewport>("desktop");
	const [undoing, setUndoing] = useState(false);
	const abortRef = useRef<AbortController | null>(null);
	const threadRef = useRef<HTMLDivElement>(null);

	const generating = status === "generating";
	const busy = generating || undoing;
	const limitReached = prompts.length >= MAX_TURNS;

	// Recupera o último design system usado, se ele ainda existir (só em conversa nova)
	useEffect(() => {
		if (initial) return;
		try {
			const saved = Number(localStorage.getItem(STORAGE_KEY));
			if (allIds.includes(saved)) setDesignSystemId(saved);
		} catch {
			// sem acesso ao armazenamento do navegador
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	useEffect(() => {
		threadRef.current?.scrollTo({ top: threadRef.current.scrollHeight });
	}, [prompts, pending]);

	function chooseDesignSystem(id: number) {
		setDesignSystemId(id);
		try {
			localStorage.setItem(STORAGE_KEY, String(id));
		} catch {
			// sem acesso ao armazenamento do navegador
		}
	}

	function openConversationUrl(id: number | null) {
		window.history.replaceState(null, "", id === null ? "/gerar" : `/gerar?c=${id}`);
	}

	function newConversation() {
		if (busy) return;
		setConversationId(null);
		setPrompts([]);
		setPrompt("");
		setResult("");
		setLive("");
		setError(null);
		setStatus("idle");
		setView("preview");
		openConversationUrl(null);
	}

	async function generate() {
		const text = prompt.trim();
		if (designSystemId === null || text === "" || busy || limitReached) return;

		const controller = new AbortController();
		abortRef.current = controller;
		setStatus("generating");
		setError(null);
		setLive("");
		setPending(text);
		setView("code");

		try {
			const response = await fetch("/api/generate", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify(
					conversationId === null
						? { id_design_system: designSystemId, prompt: text }
						: { id_conversation: conversationId, prompt: text },
				),
				signal: controller.signal,
			});

			if (!response.ok || !response.body) {
				const body = await response.json().catch(() => null);
				setError(errorMessage(response.status, body));
				setStatus("error");
				setPending(null);
				setView(result ? "preview" : "code");
				return;
			}

			const headerId = Number(response.headers.get("X-Conversation-Id"));
			const reader = response.body.getReader();
			const decoder = new TextDecoder();
			let code = "";
			for (;;) {
				const { done, value } = await reader.read();
				if (done) break;
				code += decoder.decode(value, { stream: true });
				setLive(code);
			}
			code += decoder.decode();

			if (conversationId === null && Number.isInteger(headerId) && headerId > 0) {
				setConversationId(headerId);
				openConversationUrl(headerId);
			}
			setPrompts((current) => [...current, text]);
			setPrompt("");
			setPending(null);
			setResult(code);
			setLive("");
			setStatus("idle");
			setView("preview");
		} catch {
			setLive("");
			setPending(null);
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

	async function undo() {
		if (conversationId === null || prompts.length < 2 || busy) return;
		setUndoing(true);
		setError(null);
		try {
			const response = await fetch("/api/conversations", {
				method: "PATCH",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ id_conversation: conversationId, action: "undo" }),
			});
			if (!response.ok) throw new Error("request_failed");
			const state: { conversation: { code_generated: string }; prompts: { prompt: string }[] } = await response.json();
			setResult(state.conversation.code_generated);
			setPrompts(state.prompts.map((item) => item.prompt));
			setView("preview");
		} catch {
			setError("Não foi possível desfazer. Tente novamente.");
		} finally {
			setUndoing(false);
		}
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
			<div className="flex min-h-0 flex-col gap-4 p-5">
				{prompts.length > 0 || pending !== null ? (
					<>
						<div className="flex items-center justify-between gap-2">
							<h2 className="text-sm font-extralight text-subtle">Conversa</h2>
							<div className="flex gap-1">
								<button
									type="button"
									onClick={undo}
									disabled={busy || prompts.length < 2}
									className={`${toolbarButton} text-white hover:bg-white/10`}
								>
									<Undo2 aria-hidden className="size-4" />
									Desfazer última alteração
								</button>
								<button
									type="button"
									onClick={newConversation}
									disabled={busy}
									className={`${toolbarButton} text-mint hover:bg-white/10`}
								>
									<Plus aria-hidden className="size-4" />
									Nova conversa
								</button>
							</div>
						</div>

						<div
							ref={threadRef}
							role="list"
							aria-label="Prompts da conversa"
							className="flex max-h-[40dvh] min-h-0 flex-col gap-3 overflow-y-auto lg:max-h-none lg:flex-1"
						>
							{prompts.map((text, index) => (
								<p
									key={index}
									role="listitem"
									className="max-w-[85%] self-end whitespace-pre-wrap wrap-break-word rounded-[14px] bg-raised px-4 py-3 text-[15px]"
								>
									{text}
								</p>
							))}
							{pending !== null && (
								<p
									role="listitem"
									className="max-w-[85%] self-end whitespace-pre-wrap wrap-break-word rounded-[14px] bg-raised px-4 py-3 text-[15px] opacity-70"
								>
									{pending}
								</p>
							)}
						</div>
					</>
				) : (
					<div className="lg:flex-1" />
				)}

				<div className="flex flex-col gap-4 rounded-[20px] bg-panel p-5">
					<DesignSystemSelect
						groups={groups}
						value={designSystemId}
						onChange={chooseDesignSystem}
						disabled={busy || conversationId !== null}
					/>

					<div>
						<label htmlFor="prompt" className="sr-only">
							{conversationId === null ? "Descrição do componente" : "Descreva a alteração"}
						</label>
						<textarea
							id="prompt"
							value={prompt}
							onChange={(event) => setPrompt(event.target.value)}
							onKeyDown={handleKeyDown}
							placeholder={
								conversationId === null ? "O que você quer construir hoje?" : "O que você quer alterar no componente?"
							}
							maxLength={MAX_PROMPT_LENGTH}
							disabled={limitReached}
							rows={conversationId === null ? 5 : 3}
							className="w-full resize-none rounded-[14px] bg-raised p-4 text-[15px] outline-none placeholder:text-[#9a9a9a] focus-visible:outline-2 focus-visible:outline-mint disabled:opacity-50"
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
						<Button
							onClick={generate}
							disabled={designSystemId === null || prompt.trim() === "" || undoing || limitReached}
						>
							{conversationId === null ? "Gerar componente" : "Aplicar alteração"}
						</Button>
					)}

					<div aria-live="polite" className="min-h-5 text-sm">
						{generating && <p className="text-subtle">Gerando…</p>}
						{limitReached && !generating && (
							<p className="text-subtle">
								Limite de {MAX_TURNS} alterações atingido. Inicie uma nova conversa.
							</p>
						)}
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