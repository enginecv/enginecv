import { describe, expect, it } from "vitest";
import { makeCv } from "../../../test/setup/letter-fixtures";
import { resolveSignature, safeHref, safeImageUrl } from "./resolve";
import { emailSignatureSchema, type EmailSignature } from "./schema";

function signature(overrides: Partial<EmailSignature> = {}): EmailSignature {
    return emailSignatureSchema.parse({ id: "s1", cvId: "cv-1", ...overrides });
}

describe("resolveSignature", () => {
    it("reads details from the CV and says so", () => {
        const resolved = resolveSignature(signature(), makeCv());
        expect(resolved.details).toMatchObject({ name: "Amina Hodzic", title: "Senior Product Designer", email: "amina@example.com", address: "Berlin, Germany" });
        expect(resolved.sources.name).toBe("cv");
        expect(resolved.sources.company).toBe("empty");
    });

    it("prefers an override and leaves out a hidden detail", () => {
        const resolved = resolveSignature(signature({ detailOverrides: { name: "Amina H.", company: "Acme" }, hiddenDetails: ["phone"] }), makeCv());
        expect(resolved.details.name).toBe("Amina H.");
        expect(resolved.sources.name).toBe("override");
        expect(resolved.details.company).toBe("Acme");
        expect(resolved.details.phone).toBe("");
        expect(resolved.sources.phone).toBe("hidden");
    });

    it("uses the CV's profile links until the signature has its own list", () => {
        const cv = makeCv();
        cv.basics.linkedin = "linkedin.com/in/amina";
        cv.basics.customLinks = [{ id: "c1", name: "Dribbble", url: "https://dribbble.com/amina", label: "", icon: "auto" }];
        expect(resolveSignature(signature(), cv).links).toEqual([
            { label: "LinkedIn", href: "https://linkedin.com/in/amina", name: "LinkedIn", icon: "auto" },
            { label: "Dribbble", href: "https://dribbble.com/amina", name: "Dribbble", icon: "auto" },
        ]);
        const own = resolveSignature(signature({ links: [{ id: "l1", name: "Website", label: "Portfolio", url: "amina.design", icon: "auto" }] }), cv);
        expect(own.links).toEqual([{ label: "Portfolio", href: "https://amina.design", name: "Website", icon: "auto" }]);
        expect(own.linksFromCv).toBe(false);
    });

    it("shows only its own values when standalone, and flags a CV that is gone", () => {
        const standalone = resolveSignature(signature({ cvId: null, standalone: true, detailOverrides: { name: "Sam" } }), makeCv());
        expect(standalone.details.name).toBe("Sam");
        expect(standalone.details.email).toBe("");
        expect(standalone.cvMissing).toBe(false);
        expect(resolveSignature(signature(), null).cvMissing).toBe(true);
    });

    it("drops links and images that are not safe to put in an email", () => {
        const resolved = resolveSignature(signature({
            links: [{ id: "l1", name: "Website", label: "x", url: "javascript:alert(1)", icon: "auto" }],
            imageUrl: "data:image/png;base64,AAAA",
            bannerUrl: "http://example.com/banner.png",
            button: { kind: "url", label: "Book a call", url: "javascript:alert(1)" },
        }), makeCv());
        expect(resolved.links).toEqual([]);
        expect(resolved.imageUrl).toBe("");
        expect(resolved.bannerUrl).toBe("");
        expect(resolved.button).toBeNull();
    });
});

describe("URL rules", () => {
    it("accepts only public https images", () => {
        expect(safeImageUrl("https://cdn.example.com/me.jpg")).toBe("https://cdn.example.com/me.jpg");
        expect(safeImageUrl("http://cdn.example.com/me.jpg")).toBe("");
        expect(safeImageUrl("https://localhost/me.jpg")).toBe("");
    });

    it("turns bare domains into https links and keeps mailto and tel", () => {
        expect(safeHref("example.com")).toBe("https://example.com");
        expect(safeHref("mailto:a@b.co")).toBe("mailto:a@b.co");
        expect(safeHref("javascript:alert(1)")).toBe("");
    });
});

describe("signature links", () => {
    it("reads links saved before they had a network name", () => {
        const parsed = emailSignatureSchema.parse({ id: "s", standalone: true, links: [{ id: "l1", label: "Portfolio", url: "amina.design" }] });
        expect(parsed.links).toEqual([{ id: "l1", name: "Portfolio", url: "amina.design", label: "", icon: "auto" }]);
    });
});
