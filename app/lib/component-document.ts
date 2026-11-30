// Só estilos inline, fontes do Google Fonts e imagens data: são permitidos no preview
const PREVIEW_CSP =
	"default-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src data:";

// Envolve o trecho gerado em um documento HTML completo.
// Com `sandboxed`, adiciona uma política que bloqueia scripts e recursos externos (preview).
export function toDocument(code: string, options: { sandboxed?: boolean } = {}): string {
	const csp = options.sandboxed
		? `\n<meta http-equiv="Content-Security-Policy" content="${PREVIEW_CSP}">`
		: "";

	return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">${csp}
<title>Componente</title>
</head>
<body>
${code}
</body>
</html>
`;
}