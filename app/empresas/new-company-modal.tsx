"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "../components/button";
import { Modal } from "../components/modal";

// Abre pelo botão ou quando a URL tem ?nova=true
export function NewCompanyModal() {
	const router = useRouter();
	const searchParams = useSearchParams();
	const [openByButton, setOpenByButton] = useState(false);
	const [name, setName] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [saving, setSaving] = useState(false);

	const openByQuery = searchParams.get("nova") === "true";
	const isOpen = openByButton || openByQuery;

	function close() {
		setOpenByButton(false);
		setName("");
		setError(null);
		if (openByQuery) router.replace("/empresas");
	}

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		setSaving(true);
		setError(null);

		const response = await fetch("/api/companies", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ name }),
		});
		setSaving(false);

		if (!response.ok) {
			setError("Não foi possível cadastrar a empresa. Informe um nome de até 255 caracteres.");
			return;
		}

		close();
		router.refresh();
	}

	return (
		<>
			<button
				type="button"
				onClick={() => setOpenByButton(true)}
				className="inline-flex h-10 items-center gap-3 rounded-full bg-panel px-6 text-base text-mint transition hover:bg-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-mint"
			>
				<Plus aria-hidden className="size-5" />
				Nova empresa
			</button>

			{isOpen && (
				<Modal title="Cadastrar empresa" onClose={close}>
					<form onSubmit={handleSubmit} className="mt-8">
						<label htmlFor="company-name" className="sr-only">
							Nome da empresa
						</label>
						<input
							id="company-name"
							value={name}
							onChange={(event) => setName(event.target.value)}
							placeholder="Digite o nome da empresa..."
							maxLength={255}
							required
							autoFocus
							className="h-10 w-full rounded-[10px] bg-field px-5 text-[15px] outline-none placeholder:text-white/75 focus-visible:outline-2 focus-visible:outline-mint"
						/>

						{error && (
							<p role="alert" className="mt-2 text-sm text-danger">
								{error}
							</p>
						)}

						<div className="mt-10 flex gap-4">
							<Button variant="secondary" className="flex-1" onClick={close}>
								Cancelar
							</Button>
							<Button type="submit" className="flex-1" disabled={saving}>
								{saving ? "Cadastrando..." : "Cadastrar"}
							</Button>
						</div>
					</form>
				</Modal>
			)}
		</>
	);
}