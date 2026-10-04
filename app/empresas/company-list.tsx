"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Check, Pencil, Trash2, X } from "lucide-react";
import type { Company } from "../lib/companies";
import { ConfirmModal } from "../components/confirm-modal";

const iconButton = "grid size-9 shrink-0 place-items-center rounded-lg transition hover:bg-raised focus-visible:outline-2 focus-visible:outline-mint disabled:opacity-50";

export function CompanyList({ companies }: { companies: Company[] }) {
	const router = useRouter();
	const [editingId, setEditingId] = useState<number | null>(null);
	const [editName, setEditName] = useState("");
	const [deleting, setDeleting] = useState<Company | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);

	function startEditing(company: Company) {
		setEditingId(company.id_company);
		setEditName(company.name);
		setError(null);
	}

	function closeDelete() {
		setDeleting(null);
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

	async function confirmDelete() {
		if (!deleting) return;
		setBusy(true);
		setError(null);

		const response = await fetch("/api/companies", {
			method: "DELETE",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ id_company: deleting.id_company }),
		});
		setBusy(false);

		if (!response.ok) {
			setError("Não foi possível excluir a empresa.");
			return;
		}
		setDeleting(null);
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
			{error && !deleting && (
				<p role="alert" className="mb-4 text-sm text-danger">
					{error}
				</p>
			)}

			<ul className="flex flex-col gap-5">
				{companies.map((company) => (
					<li
						key={company.id_company}
						className="flex min-h-17.5 items-center gap-2 rounded-[20px] bg-panel px-5 py-3 sm:px-7.5"
					>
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
								<h2 className="min-w-0 flex-1 truncate text-xl sm:text-2xl">{company.name}</h2>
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
									onClick={() => setDeleting(company)}
									className={`${iconButton} text-danger`}
								>
									<Trash2 aria-hidden className="size-5" />
								</button>
							</>
						)}
					</li>
				))}
			</ul>

			{deleting && (
				<ConfirmModal
					title={`Excluir ${deleting.name}`}
					description="Você tem certeza que deseja excluir a empresa? Todos os design systems dessa empresa serão excluídos nessa ação. Esta ação é irreversível."
					confirmLabel="Excluir"
					busy={busy}
					error={error}
					onConfirm={confirmDelete}
					onClose={closeDelete}
				/>
			)}
		</>
	);
}