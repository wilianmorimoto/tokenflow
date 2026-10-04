"use client";

import { Button } from "./button";
import { Modal } from "./modal";

type ConfirmModalProps = {
	title: string;
	description: string;
	confirmLabel: string;
	busy: boolean;
	error: string | null;
	onConfirm: () => void;
	onClose: () => void;
};

export function ConfirmModal({
	title,
	description,
	confirmLabel,
	busy,
	error,
	onConfirm,
	onClose,
}: ConfirmModalProps) {
	return (
		<Modal title={title} onClose={onClose}>
			<p className="mt-6 text-center text-[15px] text-subtle">{description}</p>

			{error && (
				<p role="alert" className="mt-3 text-center text-sm text-danger">
					{error}
				</p>
			)}

			<div className="mt-10 flex gap-4">
				<Button variant="secondary" className="flex-1" onClick={onClose}>
					Cancelar
				</Button>
				<Button variant="danger" className="flex-1" onClick={onConfirm} disabled={busy}>
					{busy ? "Excluindo..." : confirmLabel}
				</Button>
			</div>
		</Modal>
	);
}