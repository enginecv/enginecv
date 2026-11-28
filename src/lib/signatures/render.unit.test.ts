import { describe, expect, it } from "vitest";
import { makeCv } from "../../../test/setup/letter-fixtures";
import { renderSignatureHtml, renderSignatureText, mixWithWhite } from "./render";
import { resolveSignature } from "./resolve";
import { emailSignatureSchema, SIGNATURE_LAYOUTS, type EmailSignature } from "./schema";

function resolved(overrides: Partial<EmailSignature> = {}, cv = makeCv()) {
    return resolveSignature(emailSignatureSchema.parse({ id: "s1", cvId: "cv-1", ...overrides }), cv);
}

describe("renderSignatureHtml", () => {
    it.each(SIGNATURE_LAYOUTS)("draws the %s layout with tables and inline styles only", (layout) => {
        const html = renderSignatureHtml(resolved({ design: { layout } as EmailSignature["design"] }));
        expect(html).toContain("Amina Hodzic");
        expect(html).toContain('href="mailto:amina@example.com"');
        expect(html).toContain('href="tel:+49301234567"');
        expect(html.startsWith("<table")).toBe(true);
        expect(html).not.toMatch(/<style|class=|<script|<svg|display:\s*flex/i);
    });

    it("escapes everything the person typed", () => {
        const html = renderSignatureHtml(resolved({ detailOverrides: { name: '<img src=x onerror="alert(1)">', company: "A & B" }, disclaimer: "Line one\n<b>two</b>" }));
        expect(html).not.toContain("<img src=x");
        expect(html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
        expect(html).toContain("A &amp; B");
        expect(html).toContain("Line one<br />&lt;b&gt;two&lt;/b&gt;");
    });

    it("links the image and banner by address and sizes them", () => {
        const html = renderSignatureHtml(resolved({ imageUrl: "https://cdn.example.com/me.jpg", bannerUrl: "https://cdn.example.com/b.png", bannerHref: "example.com" }));
        expect(html).toContain('src="https://cdn.example.com/me.jpg"');
        expect(html).toContain('width="72" height="72"');
        expect(html).toContain('<a href="https://example.com" style="text-decoration:none;"><img src="https://cdn.example.com/b.png"');
    });

    it("leaves out hidden details", () => {
        const html = renderSignatureHtml(resolved({ hiddenDetails: ["phone", "address"] }));
        expect(html).not.toContain("1234567");
        expect(html).not.toContain("Berlin");
    });
});

describe("renderSignatureText", () => {
    it("gives the same details as lines of plain text", () => {
        const text = renderSignatureText(resolved({ detailOverrides: { company: "Acme" }, button: { label: "Book a call", url: "cal.com/amina" }, disclaimer: "Confidential." }));
        expect(text.split("\n")).toEqual([
            "Amina Hodzic",
            "Senior Product Designer, Acme",
            "+49 30 1234567 | amina@example.com",
            "Berlin, Germany",
            "Book a call: https://cal.com/amina",
            "",
            "Confidential.",
        ]);
    });
});

describe("mixWithWhite", () => {
    it("moves a colour toward white", () => {
        expect(mixWithWhite("#000000", 0.5)).toBe("#808080");
        expect(mixWithWhite("#ffffff", 0.3)).toBe("#ffffff");
    });
});
