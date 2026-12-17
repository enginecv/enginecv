import { describe, expect, it } from "vitest";
import { countWords } from "@/lib/content-depth/word-count";
import { getGalleryTemplates } from "../gallery";
import { de } from "@/lib/i18n/de";
import { getLocalizedTemplateProse, getTemplateProse, templateProseParagraphs } from "./index";

/** Shown text under each English template page, on top of the translated summary and facts. */
const TEMPLATE_PROSE_MIN = 300;
const TEMPLATE_PROSE_MAX = 500;

describe("template prose", () => {
    const slugs = getGalleryTemplates().map(({ slug }) => slug);

    it("has a prose module for every gallery template", () => {
        expect(slugs.filter((slug) => !getTemplateProse(slug))).toEqual([]);
    });

    it(`keeps each template's prose between ${TEMPLATE_PROSE_MIN} and ${TEMPLATE_PROSE_MAX} words`, () => {
        const outside = slugs
            .map((slug) => ({ slug, words: countWords(templateProseParagraphs(getTemplateProse(slug)!).join("\n\n")) }))
            .filter(({ words }) => words < TEMPLATE_PROSE_MIN || words > TEMPLATE_PROSE_MAX);
        expect(outside).toEqual([]);
    });

    it("gives every template at least two overview paragraphs, two build paragraphs, three tips and two alternatives", () => {
        for (const slug of slugs) {
            const prose = getTemplateProse(slug)!;
            expect(prose.slug).toBe(slug);
            expect(prose.overview.length).toBeGreaterThanOrEqual(2);
            expect(prose.build.length).toBeGreaterThanOrEqual(2);
            expect(prose.tips.length).toBeGreaterThanOrEqual(3);
            expect(prose.alternatives.length).toBeGreaterThanOrEqual(2);
        }
    });

    it("only recommends templates that exist", () => {
        const names = ["Modern", "ATS Plain", "Sidebar", "Photo Header", "Lebenslauf", "Timeline", "Executive", "Developer"];
        for (const slug of slugs) {
            for (const item of getTemplateProse(slug)!.alternatives) {
                expect(names.some((name) => item.includes(name)), item).toBe(true);
            }
        }
    });
});

describe("German template prose", () => {
    const entries = getGalleryTemplates().map(({ slug }) => ({ slug, prose: getLocalizedTemplateProse("de", slug)! }));

    it("covers every gallery template with enough text to be listed in the sitemap", () => {
        const thin = entries
            .map(({ slug, prose }) => ({ slug, words: prose ? countWords(templateProseParagraphs(prose).join("\n\n")) : 0 }))
            .filter(({ words }) => words < 250);
        expect(thin).toEqual([]);
        expect(entries.every(({ slug, prose }) => prose.slug === slug)).toBe(true);
    });

    it("has a unique title and description that fit a search result", () => {
        const pages = entries.map(({ prose }) => prose.page);
        expect(new Set(pages.map(({ title }) => title)).size).toBe(pages.length);
        expect(new Set(pages.map(({ description }) => description)).size).toBe(pages.length);
        expect(pages.filter(({ title }) => title.length > 60)).toEqual([]);
        expect(pages.filter(({ description }) => description.length > 160)).toEqual([]);
    });

    it("recommends other templates by the names the German site shows", () => {
        for (const { slug, prose } of entries) {
            const others = entries.filter((entry) => entry.slug !== slug).map((entry) => de[`template.name.${entry.slug}`]!);
            for (const item of prose.alternatives) {
                expect(others.some((name) => item.includes(name)), item).toBe(true);
            }
        }
    });

    it("has no text for languages that were not written yet", () => {
        expect(getLocalizedTemplateProse("fr", "modern")).toBeUndefined();
    });
});
