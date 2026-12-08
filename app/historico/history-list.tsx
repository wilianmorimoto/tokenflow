"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Code, SquarePen, Trash2 } from "lucide-react";
import { Button, buttonClassName } from "../components/button";
import { CodeViewer } from "../components/code-viewer";
import { Modal } from "../components/modal";
import type { ConversationPage, ConversationSummary } from "../lib/conversations";

type Viewing = { item: ConversationSummary; code: string | null; failed: boolean };

// Fuso fixo para o servidor e o navegador gerarem o mesmo texto
const dateFormat = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: "America/Sao_Paulo" });
const timeFormat = new Intl.DateTimeFormat("pt-BR", { timeStyle: "short", timeZone: "America/Sao_Paulo" });

function formatDateTime(iso: string): string {
	const date = new Date(iso);
	return `${dateFormat.format(date)} ${timeFormat.format(date)}`;
}

const smallButton =
	"inline-flex h-8 items-center gap-2 rounded-lg px-3 text-sm transition focus-visible:outline-2 focus-visible:outline-mint disabled:opacity-50";

export function HistoryList({ initial }: { initial: ConversationPage }) {
	const [items, setItems] = useState(initial.items);
	const [nextCursor, setNextCursor] = useState(initial.next_cursor);
	const [loadingMore, setLoadingMore] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [viewing, setViewing] = useState<Viewing | null>(null);
	const [confirmingId, setConfirmingId] = useState<number | null>(null);
	const [deletingId, setDeletingId] = useState<number | null>(null);
	const viewingIdRef = useRef<number | null>(null);

	async function loadMore() {
		if (nextCursor === null || loadingMore) return;
		setLoadingMore(true);
		setError(null);
		try {
			const response = await fetch(`/api/conversations?before=${encodeURIComponent(nextCursor)}`);
			if (!response.ok) throw new Error("request_failed");
			const page: ConversationPage = await response.json();
			setItems((current) => {
				const known = new Set(current.map((item) => item.id_conversation));
				return [...current, ...page.items.filter((item) => !known.has(item.id_conversation))];
			});
			setNextCursor(page.next_cursor);
		} catch {
			setError("Não foi possível carregar mais itens. Tente novamente.");
		} finally {
			setLoadingMore(false);
		}
	}

	// O código final é buscado só ao abrir, para a lista carregar leve
	async function viewCode(item: ConversationSummary) {
		viewingIdRef.current = item.id_conversation;
		setViewing({ item, code: null, failed: false });

		try {
			const response = await fetch(`/api/conversations?id=${item.id_conversation}`);
			if (!response.ok) throw new Error("request_failed");
			const { conversation }: { conversation: { code_generated: string } } = await response.json();
			if (viewingIdRef.current === item.id_conversation) {
				setViewing({ item, code: conversation.code_generated, failed: false });
			}
		} catch {
			if (viewingIdRef.current === item.id_conversation) setViewing({ item, code: null, failed: true });
		}
	}

	function closeViewer() {
		viewingIdRef.current = null;
		setViewing(null);
	}

	async function remove(item: ConversationSummary) {
		setDeletingId(item.id_conversation);
		setError(null);
		try {
			const response = await fetch("/api/conversations", {
				method: "DELETE",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ id_conversation: item.id_conversation }),
			});
			// 404 significa que o item já tinha sido removido
			if (!response.ok && response.status !== 404) throw new Error("request_failed");
			setItems((current) => current.filter((other) => other.id_conversation !== item.id_conversation));
			setConfirmingId(null);
		} catch {
			setError("Não foi possível excluir. Tente novamente.");
		} finally {
			setDeletingId(null);
		}
	}

	if (items.length === 0) {
		return (
			<div className="flex flex-col items-start gap-5 rounded-[20px] bg-panel p-8">
				<p className="text-lg text-subtle">Você ainda não gerou nenhum componente.</p>
				<Link href="/gerar" className={buttonClassName("primary")}>
					Ir para a geração
				</Link>
			</div>
		);
	}

	return (
		<>
			<ul className="flex flex-col gap-4">
				{items.map((item) => {
					const confirming = confirmingId === item.id_conversation;
					const deleting = deletingId === item.id_conversation;
					return (
						<li key={item.id_conversation} className="rounded-[20px] bg-panel p-5">
							<div className="flex items-center justify-between gap-4">
								<p className="min-w-0 truncate text-[17px]">
									{item.design_system_title}
									<span className="font-extralight text-subtle"> • {item.company_name}</span>
								</p>
								<button
									type="button"
									onClick={() => viewCode(item)}
									className={`${smallButton} shrink-0 bg-raised text-mint hover:brightness-125`}
								>
									<Code aria-hidden className="size-4" />
									Ver código
								</button>
							</div>

							<hr className="my-4 border-white/10" />

							<p className="whitespace-pre-wrap wrap-break-word text-[15px] text-subtle">{item.title}</p>

							<p className="mt-3 text-sm font-extralight text-subtle">
								{item.turns === 1 ? "1 prompt" : `${item.turns} prompts`} • Atualizada em{" "}
								<time dateTime={item.updated_at}>{formatDateTime(item.updated_at)}</time>
							</p>

							<div className="mt-4 flex flex-wrap items-center justify-between gap-3">
								<Link
									href={`/gerar?c=${item.id_conversation}`}
									className={`${smallButton} text-white hover:bg-white/10`}
								>
									<SquarePen aria-hidden className="size-4" />
									Abrir no gerador
								</Link>

								{confirming ? (
									<div className="flex items-center gap-1" role="group" aria-label="Confirmar exclusão">
										<span className="mr-2 text-sm">Excluir do histórico?</span>
										<button
											type="button"
											onClick={() => remove(item)}
											disabled={deleting}
											className={`${smallButton} bg-danger text-white hover:brightness-110`}
										>
											{deleting ? "Excluindo…" : "Excluir"}
										</button>
										<button
											type="button"
											onClick={() => setConfirmingId(null)}
											disabled={deleting}
											className={`${smallButton} text-white hover:bg-white/10`}
										>
											Cancelar
										</button>
									</div>
								) : (
									<button
										type="button"
										onClick={() => setConfirmingId(item.id_conversation)}
										className={`${smallButton} text-subtle hover:bg-white/10 hover:text-white`}
									>
										<Trash2 aria-hidden className="size-4" />
										Excluir
									</button>
								)}
							</div>
						</li>
					);
				})}
			</ul>

			<div aria-live="polite" className="mt-4 min-h-5 text-sm">
				{error && (
					<p role="alert" className="text-danger">
						{error}
					</p>
				)}
			</div>

			{nextCursor !== null && (
				<div className="mt-2">
					<Button variant="secondary" onClick={loadMore} disabled={loadingMore}>
						{loadingMore ? "Carregando…" : "Carregar mais"}
					</Button>
				</div>
			)}

			{viewing && (
				<Modal
					title={`${viewing.item.design_system_title} • ${viewing.item.company_name}`}
					onClose={closeViewer}
					size="wide"
				>
					<div className="h-[65dvh] overflow-hidden rounded-xl">
						{viewing.code !== null ? (
							<CodeViewer code={viewing.code} filename={`componente-${viewing.item.id_conversation}.html`} />
						) : (
							<div className="grid h-full place-items-center bg-[#0d1117] text-subtle">
								{viewing.failed ? "Não foi possível carregar o código." : "Carregando código…"}
							</div>
						)}
					</div>
				</Modal>
			)}
		</>
	);
}