import { describe, expect, it } from "vitest";
import { normalizeTime } from "./time-picker";

describe("normalizeTime", () => {
    it("reads the ways people type a time", () => {
        expect(normalizeTime("9")).toBe("09:00");
        expect(normalizeTime("930")).toBe("09:30");
        expect(normalizeTime("0930")).toBe("09:30");
        expect(normalizeTime("9:30")).toBe("09:30");
        expect(normalizeTime("9.30")).toBe("09:30");
        expect(normalizeTime(" 23:59 ")).toBe("23:59");
    });

    it("treats an empty entry as no time", () => {
        expect(normalizeTime("")).toBe("");
        expect(normalizeTime("   ")).toBe("");
    });

    it("rejects text that is not a time", () => {
        expect(normalizeTime("24:00")).toBeNull();
        expect(normalizeTime("9:60")).toBeNull();
        expect(normalizeTime("noon")).toBeNull();
        expect(normalizeTime("9:3")).toBeNull();
    });
});
