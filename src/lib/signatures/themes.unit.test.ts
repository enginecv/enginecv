import { describe, expect, it } from "vitest";
import { contrastRatio } from "./color";
import { emailSignatureSchema } from "./schema";
import { applyTheme, SIGNATURE_THEMES } from "./themes";

describe("signature themes", () => {
    it.each(SIGNATURE_THEMES.map((entry) => [entry.id, entry.design] as const))("%s keeps text and links readable on its card", (_id, design) => {
        const background = design.card.background || "#ffffff";
        expect(contrastRatio(design.textColor, background)).toBeGreaterThanOrEqual(4.5);
        expect(contrastRatio(design.accentColor, background)).toBeGreaterThanOrEqual(3);
    });

    it("changes the look and keeps what the person typed", () => {
        const before = emailSignatureSchema.parse({ id: "s", standalone: true, design: { details: { letters: { phone: "T" } } } }).design;
        const after = applyTheme(before, "midnight");
        expect(after).toMatchObject({ theme: "midnight", columns: 2, card: { background: "#111827" } });
        expect(after.details.letters.phone).toBe("T");
    });
});
