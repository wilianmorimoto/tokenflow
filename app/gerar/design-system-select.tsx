"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { ChevronDown } from "lucide-react";

export type SelectGroup = {
	id_company: number;
	name: string;
	designSystems: { id_design_system: number; title: string }[];
};

type Props = {
	groups: SelectGroup[];
	value: number | null;
	onChange: (idDesignSystem: number) => void;
	disabled?: boolean;
};

// Lista de design systems agrupada pelo nome da empresa
export function DesignSystemSelect({ groups, value, onChange, disabled }: Props) {
	const id = useId();
	const rootRef = useRef<HTMLDivElement>(null);
	const [open, setOpen] = useState(false);
	const [active, setActive] = useState(0);

	const options = groups.flatMap((group) =>
		group.designSystems.map((ds) => ({
			id: ds.id_design_system,
			title: ds.title,
			company: group.name,
		})),
	);
	const selected = options.find((option) => option.id === value);

	useEffect(() => {
		if (!open) return;
		function closeOnOutsideClick(event: PointerEvent) {
			if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
		}
		document.addEventListener("pointerdown", closeOnOutsideClick);
		return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
	}, [open]);

	function openList() {
		const index = options.findIndex((option) => option.id === value);
		setActive(index >= 0 ? index : 0);
		setOpen(true);
	}

	function select(index: number) {
		onChange(options[index].id);
		setOpen(false);
	}

	function handleKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
		if (event.key === "ArrowDown" || event.key === "ArrowUp") {
			event.preventDefault();
			if (!open) return openList();
			const step = event.key === "ArrowDown" ? 1 : -1;
			setActive((index) => Math.min(Math.max(index + step, 0), options.length - 1));
		} else if (event.key === "Home" && open) {
			event.preventDefault();
			setActive(0);
		} else if (event.key === "End" && open) {
			event.preventDefault();
			setActive(options.length - 1);
		} else if ((event.key === "Enter" || event.key === " ") && open) {
			event.preventDefault();
			select(active);
		} else if (event.key === "Escape" && open) {
			event.preventDefault();
			event.stopPropagation();
			setOpen(false);
		}
	}

	let optionIndex = -1;

	return (
		<div
			ref={rootRef}
			onBlur={(event) => {
				if (!rootRef.current?.contains(event.relatedTarget as Node | null)) setOpen(false);
			}}
			className="relative"
		>
			<button
				type="button"
				role="combobox"
				aria-label="Design system"
				aria-haspopup="listbox"
				aria-expanded={open}
				aria-controls={`${id}-list`}
				aria-activedescendant={open ? `${id}-option-${active}` : undefined}
				disabled={disabled}
				onClick={() => (open ? setOpen(false) : openList())}
				onKeyDown={handleKeyDown}
				className="flex h-10 w-full items-center gap-3 rounded-full bg-raised px-5 text-left text-[15px] transition hover:brightness-125 focus-visible:outline-2 focus-visible:outline-mint disabled:opacity-50"
			>
				<span className="min-w-0 flex-1 truncate">
					{selected ? (
						<>
							{selected.title}
							<span className="font-extralight text-subtle"> • {selected.company}</span>
						</>
					) : (
						"Selecione um design system"
					)}
				</span>
				<ChevronDown aria-hidden className={`size-4 shrink-0 transition ${open ? "rotate-180" : ""}`} />
			</button>

			{open && (
				<ul
					id={`${id}-list`}
					role="listbox"
					aria-label="Design systems"
					className="absolute left-0 right-0 z-30 mt-2 max-h-72 overflow-y-auto rounded-2xl bg-raised py-2 shadow-xl ring-1 ring-white/10"
				>
					{groups.map((group) => (
						<li key={group.id_company} role="group" aria-label={group.name}>
							<p aria-hidden className="px-5 pb-1 pt-2 text-xs font-extralight uppercase tracking-wide text-subtle">
								{group.name}
							</p>
							<ul role="presentation">
								{group.designSystems.map((ds) => {
									optionIndex += 1;
									const index = optionIndex;
									return (
										<li
											key={ds.id_design_system}
											id={`${id}-option-${index}`}
											role="option"
											aria-selected={ds.id_design_system === value}
											onMouseDown={(event) => event.preventDefault()}
											onMouseEnter={() => setActive(index)}
											onClick={() => select(index)}
											className={`cursor-pointer truncate px-5 py-2 text-[15px] ${index === active ? "bg-white/10" : ""
												} ${ds.id_design_system === value ? "text-mint" : ""}`}
										>
											{ds.title}
										</li>
									);
								})}
							</ul>
						</li>
					))}
				</ul>
			)}
		</div>
	);
}