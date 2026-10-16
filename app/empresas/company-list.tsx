"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, Pencil, Plus, Trash2, X } from "lucide-react";
import type { Company } from "../lib/companies";
import type { DesignSystem } from "../lib/design-system-tokens";
import { ConfirmModal } from "../components/confirm-modal";
import { DesignSystemModal } from "./design-system-modal";
import { DesignSystemSummary } from "./design-system-summary";

const iconButton =
	"grid size-9 shrink-0 place-items-center rounded-lg transition hover:bg-raised focus-visible:outline-2 focus-visible:outline-mint disabled:opacity-50";

type DesignSystemModalState = {
	company: Company;
	designSystem: DesignSystem | null;
	// Muda a cada abertura para reiniciar o formulário
	key: number;
};

export function CompanyList({
	companies,
	designSystems,
}: {
	companies: Company[];
	designSystems: DesignSystem[];
}) {
	const router = useRouter();
	const [editingId, setEditingId] = useState<number | null>(null);
	const [editName, setEditName] = useState("");
	const [expanded, setExpanded] = useState<Set<number>>(new Set());
	const [deletingCompany, setDeletingCompany] = useState<Company | null>(null);
	const [deletingDs, setDeletingDs] = useState<DesignSystem | null>(null);
	const [dsModal, setDsModal] = useState<DesignSystemModalState | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);

	function startEditing(company: Company) {
		setEditingId(company.id_company);
		setEditName(company.name);
		setError(null);
	}

	function toggle(idCompany: number, open?: boolean) {
		setExpanded((current) => {
			const next = new Set(current);
			const shouldOpen = open ?? !next.has(idCompany);
			if (shouldOpen) next.add(idCompany);
			else next.delete(idCompany);
			return next;
		});
	}

	function openDsModal(company: Company, designSystem: DesignSystem | null) {
		toggle(company.id_company, true);
		setDsModal({ company, designSystem, key: Date.now() });
	}

	function closeDeletes() {
		setDeletingCompany(null);
		setDeletingDs(null);
		setError(null);
	}

	async function save(event: FormEvent<HTMLFormElement>, idCompany: number) {
		event.preventDefault();
		setBusy(true);
		setError(null);

		const response = await fetch("/api/companies", {
			method: "PUT",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ id_company: idCompany, name: editName }),
		});
		setBusy(false);

		if (!response.ok) {
			setError("Não foi possível salvar. Informe um nome de até 255 caracteres.");
			return;
		}
		setEditingId(null);
		router.refresh();
	}

	async function confirmDelete(url: string, body: Record<string, number>, message: string) {
		setBusy(true);
		setError(null);

		const response = await fetch(url, {
			method: "DELETE",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(body),
		});
		setBusy(false);

		if (!response.ok) {
			setError(message);
			return;
		}
		closeDeletes();
		router.refresh();
	}

	if (companies.length === 0) {
		return (
			<p className="rounded-[20px] bg-panel p-8 text-center text-subtle">
				Nenhuma empresa cadastrada ainda. Use o botão “Nova empresa”.
			</p>
		);
	}

	return (
		<>
			{error && !deletingCompany && !deletingDs && (
				<p role="alert" className="mb-4 text-sm text-danger">
					{error}
				</p>
			)}

			<ul className="flex flex-col gap-5">
				{companies.map((company) => {
					const items = designSystems.filter((ds) => ds.id_company === company.id_company);
					const isOpen = expanded.has(company.id_company);
					const panelId = `company-${company.id_company}-design-systems`;

					return (
						<li key={company.id_company} className="rounded-[20px] bg-panel">
							<div className="flex min-h-17.5 items-center gap-2 px-5 py-3 sm:px-7.5">
								{editingId === company.id_company ? (
									<form
										onSubmit={(event) => save(event, company.id_company)}
										className="flex min-w-0 flex-1 items-center gap-2"
									>
										<input
											aria-label="Nome da empresa"
											value={editName}
											onChange={(event) => setEditName(event.target.value)}
											onKeyDown={(event) => event.key === "Escape" && setEditingId(null)}
											maxLength={255}
											required
											autoFocus
											className="h-10 min-w-0 flex-1 rounded-[10px] bg-field px-4 text-lg outline-none focus-visible:outline-2 focus-visible:outline-mint"
										/>
										<button
											type="submit"
											aria-label="Salvar"
											disabled={busy}
											className={`${iconButton} text-mint`}
										>
											<Check aria-hidden className="size-5" />
										</button>
										<button
											type="button"
											aria-label="Cancelar edição"
											onClick={() => setEditingId(null)}
											className={`${iconButton} text-subtle`}
										>
											<X aria-hidden className="size-5" />
										</button>
									</form>
								) : (
									<>
										<button
											type="button"
											aria-expanded={isOpen}
											aria-controls={panelId}
											onClick={() => toggle(company.id_company)}
											className="flex min-w-0 flex-1 items-center gap-3 rounded-lg py-1 text-left focus-visible:outline-2 focus-visible:outline-mint"
										>
											<ChevronDown
												aria-hidden
												className={`size-5 shrink-0 text-subtle transition ${isOpen ? "" : "-rotate-90"}`}
											/>
											<span className="truncate text-xl sm:text-2xl">{company.name}</span>
											<span className="hidden shrink-0 text-xs font-extralight text-subtle sm:inline">
												{items.length === 1 ? "1 design system" : `${items.length} design systems`}
											</span>
										</button>
										<button
											type="button"
											aria-label={`Novo design system em ${company.name}`}
											onClick={() => openDsModal(company, null)}
											className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg px-2 text-sm text-mint transition hover:bg-raised focus-visible:outline-2 focus-visible:outline-mint"
										>
											<Plus aria-hidden className="size-4" />
											DS
										</button>
										<button
											type="button"
											aria-label={`Renomear ${company.name}`}
											onClick={() => startEditing(company)}
											className={`${iconButton} text-subtle`}
										>
											<Pencil aria-hidden className="size-5" />
										</button>
										<button
											type="button"
											aria-label={`Excluir ${company.name}`}
											onClick={() => setDeletingCompany(company)}
											className={`${iconButton} text-danger`}
										>
											<Trash2 aria-hidden className="size-5" />
										</button>
									</>
								)}
							</div>

							{isOpen && (
								<div id={panelId} className="px-5 pb-2 sm:px-7.5">
									{items.length === 0 ? (
										<p className="border-t border-raised py-5 text-sm text-subtle">
											Nenhum design system cadastrado. Use o botão “DS” para criar o primeiro.
										</p>
									) : (
										<ul>
											{items.map((ds) => (
												<li key={ds.id_design_system} className="border-t border-raised py-4">
													<div className="mb-3 flex items-center gap-2">
														<h3 className="min-w-0 flex-1 truncate text-xl font-extralight text-[#eeeeee]">
															{ds.title}
														</h3>
														<button
															type="button"
															aria-label={`Editar ${ds.title}`}
															onClick={() => openDsModal(company, ds)}
															className={`${iconButton} text-subtle`}
														>
															<Pencil aria-hidden className="size-5" />
														</button>
														<button
															type="button"
															aria-label={`Excluir ${ds.title}`}
															onClick={() => setDeletingDs(ds)}
															className={`${iconButton} text-danger`}
														>
															<Trash2 aria-hidden className="size-5" />
														</button>
													</div>
													<DesignSystemSummary ds={ds} />
												</li>
											))}
										</ul>
									)}
								</div>
							)}
						</li>
					);
				})}
			</ul>

			{dsModal && (
				<DesignSystemModal
					key={dsModal.key}
					company={dsModal.company}
					designSystem={dsModal.designSystem}
					onClose={() => setDsModal(null)}
				/>
			)}

			{deletingCompany && (
				<ConfirmModal
					title={`Excluir ${deletingCompany.name}`}
					description="Você tem certeza que deseja excluir a empresa? Todos os design systems dessa empresa serão excluídos nessa ação. Esta ação é irreversível."
					confirmLabel="Excluir"
					busy={busy}
					error={error}
					onConfirm={() =>
						confirmDelete(
							"/api/companies",
							{ id_company: deletingCompany.id_company },
							"Não foi possível excluir a empresa.",
						)
					}
					onClose={closeDeletes}
				/>
			)}

			{deletingDs && (
				<ConfirmModal
					title={`Excluir ${deletingDs.title}`}
					description="Você tem certeza que deseja excluir o design system? Esta ação é irreversível."
					confirmLabel="Excluir"
					busy={busy}
					error={error}
					onConfirm={() =>
						confirmDelete(
							"/api/design-systems",
							{ id_design_system: deletingDs.id_design_system },
							"Não foi possível excluir o design system.",
						)
					}
					onClose={closeDeletes}
				/>
			)}
		</>
	);
}