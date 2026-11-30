"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import hljs from "highlight.js/lib/core";
import css from "highlight.js/lib/languages/css";
import xml from "highlight.js/lib/languages/xml";
import "highlight.js/styles/github-dark.css";
import { Check, Copy, Download } from "lucide-react";
import { toDocument } from "../lib/component-document";

hljs.registerLanguage("xml", xml);
hljs.registerLanguage("css", css);

type CodeViewerProps = {
	code: string;
	// Durante a geração o texto aparece sem cores e a rolagem acompanha o final
	streaming?: boolean;
	filename?: string;
};

const actionClass =
	"inline-flex h-8 items-center gap-2 rounded-lg px-3 text-sm text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-mint disabled:cursor-not-allowed disabled:opacity-40";

export function CodeViewer({ code, streaming = false, filename = "componente.html" }: CodeViewerProps) {
	const [copied, setCopied] = useState(false);
	const scrollRef = useRef<HTMLPreElement>(null);

	// O highlight.js escapa o HTML do código, então o resultado é seguro de inserir
	const highlighted = useMemo(
		() => (streaming ? null : hljs.highlight(code, { language: "xml" }).value),
		[code, streaming],
	);

	useEffect(() => {
		if (streaming && scrollRef.current) {
			scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
		}
	}, [code, streaming]);

	async function copy() {
		try {
			await navigator.clipboard.writeText(code);
			setCopied(true);
			setTimeout(() => setCopied(false), 2000);
		} catch {
			setCopied(false);
		}
	}

	function download() {
		const blob = new Blob([toDocument(code)], { type: "text/html;charset=utf-8" });
		const url = URL.createObjectURL(blob);
		const link = document.createElement("a");
		link.href = url;
		link.download = filename;
		link.click();
		URL.revokeObjectURL(url);
	}

	return (
		<div className="flex h-full min-h-0 flex-col bg-[#0d1117]">
			<div className="flex justify-end gap-1 border-b border-white/10 px-3 py-2">
				<button type="button" onClick={copy} disabled={!code} className={actionClass}>
					{copied ? <Check aria-hidden className="size-4 text-mint" /> : <Copy aria-hidden className="size-4" />}
					{copied ? "Copiado" : "Copiar"}
				</button>
				<span role="status" className="sr-only">
					{copied ? "Código copiado" : ""}
				</span>
				<button type="button" onClick={download} disabled={!code || streaming} className={actionClass}>
					<Download aria-hidden className="size-4" />
					Baixar .html
				</button>
			</div>
			<pre
				ref={scrollRef}
				tabIndex={0}
				aria-label="Código gerado"
				className="min-h-0 flex-1 overflow-auto p-4 text-[13px] leading-relaxed focus-visible:outline-2 focus-visible:outline-mint"
			>
				{highlighted === null ? (
					<code className="whitespace-pre-wrap wrap-break-word text-[#c9d1d9]">{code}</code>
				) : (
					<code className="hljs bg-transparent! p-0!" dangerouslySetInnerHTML={{ __html: highlighted }} />
				)}
			</pre>
		</div>
	);
}