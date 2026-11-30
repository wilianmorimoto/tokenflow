import { GoogleGenAI, ThinkingLevel } from "@google/genai";

// Modelo recomendado pelo Google para projetos novos; pode ser trocado com GEMINI_MODEL
const DEFAULT_MODEL = "gemini-3.8-flash";
// Usado quando o modelo principal está sobrecarregado, sem cota ou indisponível
const DEFAULT_FALLBACK_MODEL = "gemini-3.5-flash-lite";
// Esperas entre novas tentativas no mesmo modelo quando ele está sobrecarregado
const RETRY_DELAYS_MS = [1000, 2500];

export type GenerationFailure =
	| "missing_api_key"
	| "invalid_api_key"
	| "model_unavailable"
	| "quota_exceeded"
	| "overloaded"
	| "stream_interrupted"
	| "unknown";

class MissingApiKeyError extends Error {
	constructor() {
		super("GEMINI_API_KEY não está definida");
	}
}

let client: GoogleGenAI | null = null;

function getClient(): GoogleGenAI {
	const apiKey = process.env.GEMINI_API_KEY;
	if (!apiKey) throw new MissingApiKeyError();
	client ??= new GoogleGenAI({ apiKey });
	return client;
}

// Traduz o erro do SDK em um motivo que ajuda a corrigir a configuração
export function classifyError(error: unknown): GenerationFailure {
	if (error instanceof MissingApiKeyError) return "missing_api_key";

	const status =
		typeof error === "object" && error !== null && "status" in error
			? Number((error as { status: unknown }).status)
			: 0;
	const message = error instanceof Error ? error.message : String(error);

	if (/incomplete json segment|terminated|econnreset|socket|fetch failed/i.test(message)) {
		return "stream_interrupted";
	}
	if (/api key (not valid|expired)|api_key_invalid/i.test(message)) return "invalid_api_key";
	if (
		status === 404 ||
		/model.*(not found|no longer available|not supported|is not available)|no longer available to new users/i.test(
			message,
		)
	) {
		return "model_unavailable";
	}
	if (status === 401 || status === 403) return "invalid_api_key";
	if (status === 429) return "quota_exceeded";
	if (status === 500 || status === 503) return "overloaded";
	return "unknown";
}

async function* openStream(
	model: string,
	systemPrompt: string,
	prompt: string,
): AsyncGenerator<string> {
	const stream = await getClient().models.generateContentStream({
		model,
		contents: prompt,
		config: {
			systemInstruction: systemPrompt,
			temperature: 0.4,
			maxOutputTokens: 8192,
			// Menos "raciocínio" deixa a resposta bem mais rápida; só a família Gemini 3 aceita thinkingLevel
			...(model.startsWith("gemini-3") && {
				thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
			}),
		},
	});

	for await (const chunk of stream) {
		if (chunk.text) yield chunk.text;
	}
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Sobrecarga: tenta de novo no mesmo modelo e depois passa para o próximo.
// Sem cota ou modelo indisponível: passa direto para o próximo.
// Só repete enquanto nenhum pedaço foi enviado, para não duplicar o código.
export async function* streamWithFallback(
	models: string[],
	open: (model: string) => AsyncGenerator<string>,
	delays: number[] = RETRY_DELAYS_MS,
	wait: (ms: number) => Promise<unknown> = sleep,
): AsyncGenerator<string> {
	let lastError: unknown;

	for (const model of models) {
		for (let attempt = 0; attempt <= delays.length; attempt++) {
			let started = false;
			try {
				for await (const text of open(model)) {
					started = true;
					yield text;
				}
				return;
			} catch (error) {
				if (started) throw error;
				lastError = error;

				const reason = classifyError(error);
				console.warn(`Gemini (${model}) falhou antes da resposta: ${reason}`);
				const transient = reason === "overloaded" || reason === "stream_interrupted";
				if (transient && attempt < delays.length) {
					await wait(delays[attempt]);
					continue;
				}
				if (transient || reason === "quota_exceeded" || reason === "model_unavailable") {
					break;
				}
				throw error;
			}
		}
	}

	throw lastError;
}

// Gera o componente e devolve o texto em pedaços, conforme o Gemini produz
export function streamComponent(systemPrompt: string, prompt: string): AsyncGenerator<string> {
	const primary = process.env.GEMINI_MODEL || DEFAULT_MODEL;
	const fallback = process.env.GEMINI_FALLBACK_MODEL || DEFAULT_FALLBACK_MODEL;
	const models = primary === fallback ? [primary] : [primary, fallback];

	return streamWithFallback(models, (model) => openStream(model, systemPrompt, prompt));
}