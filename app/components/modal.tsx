"use client";

import { useEffect, useId, useRef } from "react";
import type { ReactNode } from "react";
import { X } from "lucide-react";

type ModalProps = {
	title: string;
	onClose: () => void;
	children: ReactNode;
};

// Usa o <dialog> nativo: foco preso no modal, fechamento com Esc e fundo inerte
export function Modal({ title, onClose, children }: ModalProps) {
	const dialogRef = useRef<HTMLDialogElement>(null);
	const titleId = useId();

	useEffect(() => {
		const dialog = dialogRef.current;
		if (dialog && !dialog.open) dialog.showModal();

		const previousOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		return () => {
			document.body.style.overflow = previousOverflow;
		};
	}, []);

	return (
		<dialog
			ref={dialogRef}
			aria-labelledby={titleId}
			onClose={onClose}
			onClick={(event) => {
				if (event.target === event.currentTarget) onClose();
			}}
			className="m-auto w-[calc(100%-2rem)] max-w-xl rounded-[20px] bg-canvas p-0 text-white shadow-2xl backdrop:bg-black/60"
		>
			<div className="relative px-6 pb-8 pt-14 sm:px-7.5">
				<button
					type="button"
					onClick={onClose}
					aria-label="Fechar"
					className="absolute right-4 top-4 grid size-9 place-items-center rounded-lg transition hover:bg-raised focus-visible:outline-2 focus-visible:outline-mint"
				>
					<X aria-hidden className="size-5" />
				</button>
				<h2 id={titleId} className="text-center text-2xl sm:text-3xl">
					{title}
				</h2>
				{children}
			</div>
		</dialog>
	);
}