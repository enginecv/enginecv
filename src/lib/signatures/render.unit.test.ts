import { describe, expect, it } from "vitest";
import { makeCv } from "../../../test/setup/letter-fixtures";
import { fontStackFor, renderSignatureHtml, renderSignatureText, mixWithWhite } from "./render";
import { resolveSignature } from "./resolve";
import { emailSignatureSchema, type EmailSignature } from "./schema";
import { applyTheme, SIGNATURE_THEMES } from "./themes";

function resolved(overrides: Partial<EmailSignature> = {}, cv = makeCv()) {
    return resolveSignature(emailSignatureSchema.parse({ id: "s1", cvId: "cv-1", ...overrides }), cv);
}

describe("renderSignatureHtml", () => {
    it.each(SIGNATURE_THEMES.map((entry) => entry.id))("draws the %s theme with tables and inline styles only", (id) => {
        const html = renderSignatureHtml(resolved({ design: applyTheme(emailSignatureSchema.parse({ id: "x", standalone: true }).design, id), imageUrl: "https://cdn.example.com/me.jpg" }));
        expect(html).toContain("Amina Hodzic");
        expect(html).toContain('href="mailto:amina@example.com"');
        expect(html.startsWith("<table")).toBe(true);
        expect(html).not.toMatch(/<style|class=|<script|<svg|display:\s*flex/i);
    });

    it("places blocks in two columns, in their order, and leaves hidden ones out", () => {
        const html = renderSignatureHtml(resolved({ imageUrl: "https://cdn.example.com/me.jpg", design: {
            columns: 2,
            blocks: [{ id: "image", column: 0, hidden: false }, { id: "header", column: 1, hidden: false }, { id: "details", column: 1, hidden: true }],
        } as unknown as EmailSignature["design"] }));
        const cells = html.split("<td valign=");
        expect(cells).toHaveLength(3);
        expect(cells[1]).toContain("me.jpg");
        expect(cells[2]).toContain("Amina Hodzic");
        expect(html).not.toContain("mailto:");
    });

    it("draws a card behind the signature when it has a background", () => {
        expect(renderSignatureHtml(resolved({ design: { card: { background: "#111827", padding: 20, radius: 12 } } as unknown as EmailSignature["design"] }))).toContain('bgcolor="#111827"');
        expect(renderSignatureHtml(resolved())).not.toContain("bgcolor");
    });

    it("labels details with letters or icons", () => {
        const letters = renderSignatureHtml(resolved({ design: { details: { layout: "stacked", labels: "letter" } } as unknown as EmailSignature["design"] }));
        expect(letters).toMatch(/>P<\/span>/);
        const icons = renderSignatureHtml(resolved({ design: { details: { layout: "stacked", labels: "icon" } } as unknown as EmailSignature["design"] }));
        expect(icons).toContain("/email-icons/v1/brand-circle/lucide-phone.png");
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
        const text = renderSignatureText(resolved({ detailOverrides: { company: "Acme" }, button: { kind: "url", label: "Book a call", url: "cal.com/amina" }, disclaimer: "Confidential." }));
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

    it("reads designs saved before blocks as the blocks that draw them the same way", () => {
        const sidebar = emailSignatureSchema.parse({ id: "s", standalone: true, design: { layout: "sidebar", imageShape: "rounded", linkStyle: "text", iconStyle: "monochrome" } }).design;
        expect(sidebar).toMatchObject({ columns: 2, columnDivider: true, image: { shape: "rounded" }, links: { style: "text", iconColor: "mono", iconShape: "none" } });
        expect(sidebar.blocks.find((block) => block.id === "image")?.column).toBe(0);
        expect(sidebar.blocks.find((block) => block.id === "header")?.column).toBe(1);
        const compact = emailSignatureSchema.parse({ id: "s", standalone: true, design: { layout: "compact" } }).design;
        expect(compact).toMatchObject({ columns: 1, header: { layout: "inline" } });
        expect(compact.blocks.find((block) => block.id === "image")?.hidden).toBe(true);
    });

    it("reads font keys saved before the shared picker as their names", () => {
        expect(emailSignatureSchema.parse({ id: "s", standalone: true, design: { font: "courier" } }).design.font).toBe("Courier New");
        expect(emailSignatureSchema.parse({ id: "s", standalone: true, design: { font: "Lobster" } }).design.font).toBe("Lobster");
    });
});

describe("link icons in the email", () => {
    const withLinks = (linkStyle: "icons" | "text" | "both") => resolved({
        links: [{ id: "l1", name: "LinkedIn", url: "linkedin.com/in/amina", label: "", icon: "auto" }, { id: "l2", name: "Portfolio Site", url: "amina.design", label: "Work", icon: "briefcase" }],
        design: { links: { style: linkStyle } } as unknown as EmailSignature["design"],
    });

    it("links each icon's image on enginecv.app, the same icon the editor shows", () => {
        const html = renderSignatureHtml(withLinks("icons"));
        expect(html).toContain('<a href="https://linkedin.com/in/amina" style="text-decoration:none;"><img src="https://enginecv.app/email-icons/v1/brand-circle/social-linkedin.png" alt="LinkedIn" width="24" height="24"');
        expect(html).toContain('src="https://enginecv.app/email-icons/v1/brand-circle/lucide-briefcase.png" alt="Work"');
        expect(html).not.toMatch(/>LinkedIn<\/a>/);
    });

    it("loads the icons from another site for the preview", () => {
        expect(renderSignatureHtml(withLinks("icons"), { iconOrigin: "http://localhost:3000/" })).toContain('src="http://localhost:3000/email-icons/v1/brand-circle/social-linkedin.png"');
    });

    it("links the monochrome set when chosen", () => {
        const html = renderSignatureHtml(resolved({
            links: [{ id: "l1", name: "LinkedIn", url: "linkedin.com/in/amina", label: "", icon: "auto" }],
            design: { links: { iconColor: "mono", iconShape: "rounded" } } as unknown as EmailSignature["design"],
        }));
        expect(html).toContain("/email-icons/v1/mono-rounded/social-linkedin.png");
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
