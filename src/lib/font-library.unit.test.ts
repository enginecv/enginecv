import { describe, expect, it } from "vitest";
import { isLoadableFontUrl, mergeFonts } from "./font-library";

describe("font library", () => {
    it("merges lists by name, first one winning, in order", () => {
        expect(mergeFonts(
            [{ name: "Lobster", url: "https://a" }],
            [{ name: "Lobster", url: "https://b" }, { name: "Rubik", url: "https://c" }],
        )).toEqual([{ name: "Lobster", url: "https://a" }, { name: "Rubik", url: "https://c" }]);
    });

    it("loads only https stylesheets", () => {
        expect(isLoadableFontUrl("https://fonts.googleapis.com/css2?family=Rubik")).toBe(true);
        expect(isLoadableFontUrl("http://fonts.googleapis.com/css2?family=Rubik")).toBe(false);
        expect(isLoadableFontUrl("javascript:alert(1)")).toBe(false);
    });
});
