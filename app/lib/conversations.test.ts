import { describe, expect, it, vi } from "vitest";

vi.mock("./db", () => ({ sql: vi.fn() }));

const { parseConversationId, parseCursor } = await import("./conversations");

describe("parseConversationId", () => {
	it("aceita inteiros positivos como número ou texto", () => {
		expect(parseConversationId(7)).toBe(7);
		expect(parseConversationId("42")).toBe(42);
	});

	it("rejeita zero, negativos, decimais e texto não numérico", () => {
		for (const value of [0, -1, 1.5, "0", "-3", "1.5", "abc", "", " 4", null, undefined, {}]) {
			expect(parseConversationId(value)).toBeNull();
		}
	});

	it("rejeita valores acima do limite de INT do Postgres", () => {
		expect(parseConversationId(2147483647)).toBe(2147483647);
		expect(parseConversationId(2147483648)).toBeNull();
		expect(parseConversationId("99999999999")).toBeNull();
	});
});

describe("parseCursor", () => {
	it("lê a data e o id do cursor", () => {
		expect(parseCursor("2026-11-30 10:38:00.123456+00|15")).toEqual({ at: "2026-11-30 10:38:00.123456+00", id: 15 });
		expect(parseCursor("2026-11-30 10:38:00-03|3")).toEqual({ at: "2026-11-30 10:38:00-03", id: 3 });
	});

	it("rejeita formatos inválidos e tentativas de injeção", () => {
		for (const value of [
			"",
			"15",
			"2026-11-30|15",
			"2026-11-30 10:38:00+00|0",
			"2026-11-30 10:38:00+00|x",
			"2026-11-30 10:38:00+00'; DROP TABLE conversations;--|1",
			null,
			undefined,
			42,
		]) {
			expect(parseCursor(value)).toBeNull();
		}
	});
});