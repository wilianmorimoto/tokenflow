import type { ReactNode } from "react";
import type { DesignSystem } from "../lib/design-system-tokens";

function Item({ label, className = "", children }: { label: string; className?: string; children: ReactNode }) {
	return (
		<div className={className}>
			<dt className="text-[15px]">{label}</dt>
			<dd className="mt-0.5 wrap-break-word text-xs font-extralight text-subtle">{children}</dd>
		</div>
	);
}

const px = (a: number, b: number) => `${a}px, ${b}px`;

export function DesignSystemSummary({ ds }: { ds: DesignSystem }) {
	const palette = [ds.color_brand, ds.color_text, ds.color_button_bg, ds.color_button_text];

	return (
		<dl className="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-5">
			<Item label="Font-size">{px(ds.fontsize_title, ds.fontsize_text)}</Item>
			<Item label="Padding">{px(ds.padding_vertical, ds.padding_horizontal)}</Item>
			<Item label="Botão/Input">{px(ds.height_button, ds.height_input)}</Item>
			<Item label="Border-radius">{px(ds.radius_default, ds.radius_button)}</Item>
			<Item label="Paleta de cores">
				<span className="flex gap-1.5 pt-0.5">
					{palette.map((color, index) => (
						<span
							key={index}
							className="size-5 rounded-full border border-white/30"
							style={{ background: color }}
						/>
					))}
				</span>
				<span className="sr-only">{palette.join(", ")}</span>
			</Item>
			<Item label="Fontes" className="sm:col-span-2">
				{ds.font_title}, {ds.font_text}
			</Item>
			<Item label="Box-shadow" className="col-span-2 sm:col-span-3">
				{ds.shadow_lg}, {ds.shadow_sm}
			</Item>
		</dl>
	);
}