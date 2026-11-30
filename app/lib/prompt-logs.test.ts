import { describe, expect, it, vi } from "vitest";

vi.mock("./db", () => ({ sql: vi.fn() }));

const { parsePromptLogId } = await import("./prompt-logs");

describe("parsePromptLogId", () => {
	it("aceita inteiros positivos como número ou texto", () => {
		expect(parsePromptLogId(7)).toBe(7);
		expect(parsePromptLogId("42")).toBe(42);
	});

	it("rejeita zero, negativos, decimais e texto não numérico", () => {
		for (const value of [0, -1, 1.5, "0", "-3", "1.5", "abc", "", " 4", null, undefined, {}]) {
			expect(parsePromptLogId(value)).toBeNull();
		}
	});

	it("rejeita valores acima do limite de INT do Postgres", () => {
		expect(parsePromptLogId(2147483647)).toBe(2147483647);
		expect(parsePromptLogId(2147483648)).toBeNull();
		expect(parsePromptLogId("99999999999")).toBeNull();
	});
});