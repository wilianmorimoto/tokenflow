"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { ChevronDown } from "lucide-react";
import { FONT_SUGGESTIONS, SHADOW_PRESETS, normalizeHex } from "../lib/design-system-tokens";

type FieldProps = {
	label: string;
	value: string;
	onChange: (value: string) => void;
	onFocus: () => void;
	invalid: boolean;
};

const labelClass = "mb-0.5 block text-[13px] text-subtle";
const inputClass =
	"h-9 w-full rounded-[10px] bg-field px-3 text-[15px] text-white outline-none focus-visible:outline-2 focus-visible:outline-mint aria-[invalid=true]:outline-2 aria-[invalid=true]:outline-danger";

export function TextField({ label, value, onChange, onFocus, invalid }: FieldProps) {
	const id = useId();
	return (
		<div onFocus={onFocus} className="min-w-0">
			<label htmlFor={id} className={labelClass}>
				{label}
			</label>
			<input
				id={id}
				value={value}
				onChange={(event) => onChange(event.target.value)}
				maxLength={255}
				aria-invalid={invalid}
				className={inputClass}
			/>
		</div>
	);
}

export function ColorField({ label, value, onChange, onFocus, invalid }: FieldProps) {
	const id = useId();
	return (
		<div onFocus={onFocus} className="min-w-0">
			<label htmlFor={id} className={labelClass}>
				{label}
			</label>
			<div className="relative">
				<input
					type="color"
					aria-label={`${label} (seletor de cor)`}
					value={normalizeHex(value) ?? "#000000"}
					onChange={(event) => onChange(event.target.value)}
					className="absolute left-1.5 top-1.5 size-6 cursor-pointer rounded-md border-0 bg-transparent p-0"
				/>
				<input
					id={id}
					value={value}
					onChange={(event) => onChange(event.target.value)}
					maxLength={7}
					spellCheck={false}
					aria-invalid={invalid}
					className={`${inputClass} pl-9 pr-1`}
				/>
			</div>
		</div>
	);
}

export function NumberField({ label, value, onChange, onFocus, invalid }: FieldProps) {
	const id = useId();
	return (
		<div onFocus={onFocus} className="min-w-0">
			<label htmlFor={id} className={labelClass}>
				{label}
			</label>
			<div className="relative">
				<input
					id={id}
					value={value}
					onChange={(event) => onChange(event.target.value)}
					inputMode="decimal"
					aria-invalid={invalid}
					className={`${inputClass} pr-9`}
				/>
				<span
					aria-hidden
					className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-subtle"
				>
					px
				</span>
			</div>
		</div>
	);
}

// Texto livre (qualquer fonte do Google Fonts) com lista de sugestões
export function FontField({ label, value, onChange, onFocus, invalid }: FieldProps) {
	const id = useId();
	const listId = `${id}-list`;
	const rootRef = useRef<HTMLDivElement>(null);
	const inputRef = useRef<HTMLInputElement>(null);
	const [open, setOpen] = useState(false);
	const [active, setActive] = useState(-1);

	useEffect(() => {
		if (!open) return;
		function closeOnOutsideClick(event: PointerEvent) {
			if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
		}
		document.addEventListener("pointerdown", closeOnOutsideClick);
		return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
	}, [open]);

	function select(font: string) {
		onChange(font);
		setOpen(false);
		setActive(-1);
	}

	function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
		if (event.key === "ArrowDown") {
			event.preventDefault();
			setOpen(true);
			setActive((index) => Math.min(index + 1, FONT_SUGGESTIONS.length - 1));
		} else if (event.key === "ArrowUp" && open) {
			event.preventDefault();
			setActive((index) => Math.max(index - 1, 0));
		} else if (event.key === "Enter" && open && active >= 0) {
			event.preventDefault();
			select(FONT_SUGGESTIONS[active]);
		} else if (event.key === "Escape" && open) {
			event.preventDefault();
			event.stopPropagation();
			setOpen(false);
		}
	}

	return (
		<div
			ref={rootRef}
			onFocus={onFocus}
			onBlur={(event) => {
				if (!rootRef.current?.contains(event.relatedTarget as Node | null)) setOpen(false);
			}}
			className="relative min-w-0"
		>
			<label htmlFor={id} className={labelClass}>
				{label}
			</label>
			<div className="relative">
				<input
					ref={inputRef}
					id={id}
					role="combobox"
					aria-expanded={open}
					aria-controls={listId}
					aria-autocomplete="list"
					aria-activedescendant={open && active >= 0 ? `${id}-option-${active}` : undefined}
					aria-invalid={invalid}
					value={value}
					onChange={(event) => onChange(event.target.value)}
					onKeyDown={handleKeyDown}
					maxLength={100}
					spellCheck={false}
					autoComplete="off"
					className={`${inputClass} pr-10`}
				/>
				<button
					type="button"
					tabIndex={-1}
					aria-label="Mostrar sugestões de fontes"
					onClick={() => {
						setOpen((current) => !current);
						inputRef.current?.focus();
					}}
					className="absolute right-1 top-1 grid size-7 place-items-center rounded-lg text-subtle hover:bg-white/10"
				>
					<ChevronDown aria-hidden className="size-4" />
				</button>
			</div>
			{open && (
				<ul
					id={listId}
					role="listbox"
					aria-label="Sugestões de fontes do Google Fonts"
					className="absolute left-0 right-0 z-30 mt-1 max-h-56 overflow-y-auto rounded-[10px] bg-raised py-1 shadow-xl"
				>
					{FONT_SUGGESTIONS.map((font, index) => (
						<li
							key={font}
							id={`${id}-option-${index}`}
							role="option"
							aria-selected={font === value}
							onMouseDown={(event) => event.preventDefault()}
							onClick={() => select(font)}
							className={`cursor-pointer px-3 py-1.5 text-[15px] hover:bg-field ${
								index === active ? "bg-field" : ""
							} ${font === value ? "text-mint" : ""}`}
						>
							{font}
						</li>
					))}
				</ul>
			)}
		</div>
	);
}

// Presets de sombra ou CSS personalizado
export function ShadowField({ label, value, onChange, onFocus, invalid }: FieldProps) {
	const id = useId();
	const [custom, setCustom] = useState(
		() => !SHADOW_PRESETS.some((preset) => preset.value === value),
	);
	const selected = custom
		? "custom"
		: (SHADOW_PRESETS.find((preset) => preset.value === value)?.id ?? "custom");

	function handleSelect(presetId: string) {
		if (presetId === "custom") {
			setCustom(true);
			return;
		}
		const preset = SHADOW_PRESETS.find((item) => item.id === presetId);
		if (!preset) return;
		setCustom(false);
		onChange(preset.value);
	}

	return (
		<div onFocus={onFocus} className="min-w-0">
			<label htmlFor={id} className={labelClass}>
				{label}
			</label>
			<select
				id={id}
				value={selected}
				onChange={(event) => handleSelect(event.target.value)}
				className={inputClass}
			>
				{SHADOW_PRESETS.map((preset) => (
					<option key={preset.id} value={preset.id}>
						{preset.label}
					</option>
				))}
				<option value="custom">Personalizada (CSS)</option>
			</select>
			{custom && (
				<input
					aria-label={`${label}: valor CSS de box-shadow`}
					value={value}
					onChange={(event) => onChange(event.target.value)}
					placeholder="0 5px 15px 0 rgba(0, 0, 0, 0.2)"
					maxLength={200}
					spellCheck={false}
					aria-invalid={invalid}
					className={`${inputClass} mt-2`}
				/>
			)}
		</div>
	);
}