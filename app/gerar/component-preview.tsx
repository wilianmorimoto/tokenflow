"use client";

import { useMemo } from "react";
import { toDocument } from "../lib/component-document";

export type Viewport = "mobile" | "tablet" | "desktop";

const WIDTHS: Record<Viewport, string> = {
	mobile: "390px",
	tablet: "768px",
	desktop: "100%",
};

// O código vem de um modelo, então roda em iframe sem nenhuma permissão (sandbox vazio)
// e com uma política de conteúdo que bloqueia scripts e recursos externos
export function ComponentPreview({ code, viewport }: { code: string; viewport: Viewport }) {
	const srcDoc = useMemo(() => toDocument(code, { sandboxed: true }), [code]);

	return (
		<div className="flex h-full justify-center overflow-auto bg-[#f2f2f2] p-3">
			<iframe
				title="Pré-visualização do componente gerado"
				sandbox=""
				referrerPolicy="no-referrer"
				srcDoc={srcDoc}
				style={{ width: WIDTHS[viewport], maxWidth: "100%" }}
				className="h-full min-h-80 rounded-xl bg-white shadow-sm"
			/>
		</div>
	);
}