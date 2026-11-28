import { toDocumentLink } from "@/lib/document-model";
import type { Resume } from "@/lib/schema";
import { DETAIL_KEYS, type DetailKey, type EmailSignature, type SignatureDesign, type SignatureDetails, type SignatureLink } from "./schema";

export type DetailSource = "cv" | "override" | "hidden" | "empty";

export interface ResolvedLink {
    label: string;
    href: string;
    /** The network name and icon choice, to pick the link's icon. */
    name?: string;
    icon?: string;
}

/** A signature with every value settled: what the preview and every export draw. */
export interface ResolvedSignature {
    /** The details to show; hidden ones are "". */
    details: SignatureDetails;
    /** Where each detail's value comes from, for the editor. */
    sources: Record<DetailKey, DetailSource>;
    links: ResolvedLink[];
    linksFromCv: boolean;
    /** Linked to a CV that no longer exists: only overrides are left to show. */
    cvMissing: boolean;
    /** Safe https URLs, or "" when unset or unsafe. */
    imageUrl: string;
    bannerUrl: string;
    bannerHref: string;
    button: ResolvedLink | null;
    disclaimer: string;
    design: SignatureDesign;
}

const EMPTY_DETAILS: SignatureDetails = { name: "", title: "", company: "", phone: "", email: "", website: "", address: "" };

/** The details a CV supplies. It has no company field, so that one is always the signature's own. */
export function detailsFromCv(cv: Pick<Resume, "basics">): SignatureDetails {
    const basics = cv.basics;
    return {
        name: basics.name.trim(),
        title: basics.headline.trim(),
        company: "",
        phone: basics.phone.trim(),
        email: basics.email.trim() || basics.emails.find((entry) => entry.email.trim())?.email.trim() || "",
        website: basics.website.trim(),
        address: basics.location.trim(),
    };
}

/** The CV's profile links, in the CV's own link shape and order. */
export function linksFromCv(cv: Pick<Resume, "basics">): Omit<SignatureLink, "id">[] {
    const basics = cv.basics;
    return [
        { name: "LinkedIn", url: basics.linkedin, label: "", icon: "auto" },
        { name: "GitHub", url: basics.github, label: "", icon: "auto" },
        ...basics.customLinks.map((link) => ({ name: link.name, url: link.url, label: link.label, icon: link.icon || "auto" })),
    ].filter((link) => link.url.trim());
}

/** Only public https images: mail apps block http images, and embedded (data:) ones are stripped. */
export function safeImageUrl(url: string): string {
    const trimmed = url.trim();
    if (!trimmed) return "";
    try {
        const parsed = new URL(trimmed);
        return parsed.protocol === "https:" && parsed.hostname.includes(".") ? parsed.href : "";
    } catch {
        return "";
    }
}

/** A clickable target: http(s), mailto or tel. Bare domains get https. Anything else is dropped. */
export function safeHref(url: string): string {
    return toDocumentLink(url, "")?.url ?? "";
}

/** A website shown as text: without its scheme and trailing slash. */
export function displayUrl(url: string): string {
    return url.trim().replace(/^https?:\/\//i, "").replace(/\/$/, "");
}

/**
 * Per detail: hidden, else the signature's override, else the CV's value. Never touches the CV.
 * A standalone signature, or one whose CV is gone, shows only its own values.
 */
export function resolveSignature(signature: EmailSignature, cv: Pick<Resume, "basics"> | null): ResolvedSignature {
    const fromCv = cv && !signature.standalone ? detailsFromCv(cv) : EMPTY_DETAILS;
    const details = { ...EMPTY_DETAILS };
    const sources = {} as Record<DetailKey, DetailSource>;
    for (const key of DETAIL_KEYS) {
        const override = signature.detailOverrides[key];
        if (signature.hiddenDetails.includes(key)) {
            sources[key] = "hidden";
        } else if (override !== undefined) {
            details[key] = override.trim();
            sources[key] = "override";
        } else {
            details[key] = fromCv[key];
            sources[key] = fromCv[key] ? "cv" : "empty";
        }
    }

    const useCvLinks = signature.links === null && !signature.standalone;
    const rawLinks = signature.links ?? (cv && useCvLinks ? linksFromCv(cv) : []);
    const links = rawLinks
        .map((link) => ({ label: link.label.trim() || link.name.trim() || displayUrl(link.url), href: safeHref(link.url), name: link.name, icon: link.icon }))
        .filter((link) => link.href);

    const target = signature.button.url.trim();
    const buttonHref = signature.button.kind === "email"
        ? (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target) ? `mailto:${target}` : "")
        : signature.button.kind === "phone"
            ? (/\d/.test(target) ? `tel:${target.replace(/[^\d+]/g, "")}` : "")
            : safeHref(target);
    return {
        details,
        sources,
        links,
        linksFromCv: useCvLinks,
        cvMissing: !signature.standalone && signature.cvId !== null && cv === null,
        imageUrl: safeImageUrl(signature.imageUrl),
        bannerUrl: safeImageUrl(signature.bannerUrl),
        bannerHref: safeHref(signature.bannerHref),
        button: signature.button.label.trim() && buttonHref ? { label: signature.button.label.trim(), href: buttonHref } : null,
        disclaimer: signature.disclaimer.trim(),
        design: signature.design,
    };
}
