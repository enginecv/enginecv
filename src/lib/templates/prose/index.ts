import type { Locale } from "@/lib/i18n/locales";
import type { GallerySlug } from "../gallery";
import { prose as atsPlain } from "./ats-plain";
import { DE_TEMPLATE_PROSE } from "./de";
import { prose as developer } from "./developer";
import { prose as executive } from "./executive";
import { prose as lebenslauf } from "./lebenslauf";
import { prose as modern } from "./modern";
import { prose as photoHeader } from "./photo-header";
import { prose as sidebar } from "./sidebar";
import { prose as timeline } from "./timeline";
import type { LocalizedTemplateProse, TemplateProse } from "./types";

export type { LocalizedTemplateProse, TemplateProse } from "./types";

const EN_TEMPLATE_PROSE: Record<GallerySlug, TemplateProse> = {
    modern,
    "ats-plain": atsPlain,
    sidebar,
    "photo-header": photoHeader,
    lebenslauf,
    timeline,
    executive,
    developer,
};

/** Section headings shared by every template page, for each language that has long-form text. */
export const TEMPLATE_PROSE_HEADINGS = {
    en: {
        about: "About this template",
        build: "How it is built",
        tips: "Getting the most out of it",
        alternatives: "When another template fits better",
    },
    de: {
        about: "Über diese Vorlage",
        build: "So ist sie aufgebaut",
        tips: "Tipps zum Ausfüllen",
        alternatives: "Wann eine andere Vorlage besser passt",
    },
} as const;

export type TemplateProseLocale = keyof typeof TEMPLATE_PROSE_HEADINGS;

/** Whether template pages in this language have enough original text to be listed in the sitemap. */
export function hasTemplateProse(locale: Locale): locale is TemplateProseLocale {
    return locale in TEMPLATE_PROSE_HEADINGS;
}

export function getTemplateProse(slug: string): TemplateProse | undefined {
    return (EN_TEMPLATE_PROSE as Record<string, TemplateProse | undefined>)[slug];
}

/** Long-form text with its own heading and search snippet, for a non-English page that has one. */
export function getLocalizedTemplateProse(locale: Locale, slug: string): LocalizedTemplateProse | undefined {
    return locale === "de" ? (DE_TEMPLATE_PROSE as Record<string, LocalizedTemplateProse | undefined>)[slug] : undefined;
}

/** Every paragraph of a template's long-form text, in reading order. Used by the content tests. */
export function templateProseParagraphs(prose: TemplateProse): string[] {
    return [...prose.overview, ...prose.build, ...prose.tips, ...prose.alternatives];
}
