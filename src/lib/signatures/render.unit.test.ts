import { describe, expect, it } from "vitest";
import { makeCv } from "../../../test/setup/letter-fixtures";
import { fontStackFor, renderSignatureHtml, renderSignatureText, mixWithWhite } from "./render";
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

describe("fonts", () => {
    it("writes a mail-safe font as its stack, and any other with a fallback of its kind", () => {
        expect(fontStackFor("Georgia")).toBe("Georgia, 'Times New Roman', serif");
        expect(fontStackFor("Inter")).toBe("'Inter', Arial, Helvetica, sans-serif");
        expect(fontStackFor("Playfair Display")).toContain("serif");
        expect(fontStackFor("JetBrains Mono")).toContain("monospace");
        expect(fontStackFor("Source Sans 3")).toContain("sans-serif");
    });

    it("keeps a font name from breaking out of the style attribute", () => {
        expect(fontStackFor("x';color:red\"><script>")).toBe("'xcolorredscript', Arial, Helvetica, sans-serif");
    });

    it("reads font keys saved before the shared picker as their names", () => {
        expect(emailSignatureSchema.parse({ id: "s", standalone: true, design: { font: "courier" } }).design.font).toBe("Courier New");
        expect(emailSignatureSchema.parse({ id: "s", standalone: true, design: { font: "Lobster" } }).design.font).toBe("Lobster");
    });
});

describe("link icons in the email", () => {
    const withLinks = (linkStyle: "icons" | "text" | "both") => resolved({
        links: [{ id: "l1", name: "LinkedIn", url: "linkedin.com/in/amina", label: "", icon: "auto" }, { id: "l2", name: "Portfolio Site", url: "amina.design", label: "Work", icon: "briefcase" }],
        design: { linkStyle } as EmailSignature["design"],
    });

    it("links each icon's image on enginecv.app, the same icon the editor shows", () => {
        const html = renderSignatureHtml(withLinks("icons"));
        expect(html).toContain('<a href="https://linkedin.com/in/amina" style="text-decoration:none;"><img src="https://enginecv.app/email-icons/v1/brand/social-linkedin.png" alt="LinkedIn" width="24" height="24"');
        expect(html).toContain('src="https://enginecv.app/email-icons/v1/brand/lucide-briefcase.png" alt="Work"');
        expect(html).not.toMatch(/>LinkedIn<\/a>/);
    });

    it("loads the icons from another site for the preview", () => {
        expect(renderSignatureHtml(withLinks("icons"), { iconOrigin: "http://localhost:3000/" })).toContain('src="http://localhost:3000/email-icons/v1/brand/social-linkedin.png"');
    });

    it("links the monochrome set when chosen", () => {
        const html = renderSignatureHtml(resolved({
            links: [{ id: "l1", name: "LinkedIn", url: "linkedin.com/in/amina", label: "", icon: "auto" }],
            design: { iconStyle: "monochrome-circle" } as EmailSignature["design"],
        }));
        expect(html).toContain("/email-icons/v1/monochrome-circle/social-linkedin.png");
    });

    it("shows names only, or icons with names", () => {
        const text = renderSignatureHtml(withLinks("text"));
        expect(text).not.toContain("email-icons");
        expect(text).toMatch(/>LinkedIn<\/a>/);
        const both = renderSignatureHtml(withLinks("both"));
        expect(both).toContain("social-linkedin.png");
        expect(both).toMatch(/>Work<\/a>/);
    });
});
