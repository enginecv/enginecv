import type { ResolvedSignature } from "./resolve";
import { displayUrl } from "./resolve";
import { EMAIL_ICON_SIZE, emailIconUrl, linkIconKey } from "@/lib/icons/link-icons";
import { SITE_URL } from "@/lib/site";
import { mixWithWhite } from "./color";
import { EMAIL_SAFE_FONTS } from "./schema";

export { mixWithWhite };

/**
 * Email HTML for a signature: tables and inline styles only, since mail apps drop <style> blocks,
 * flexbox, web fonts and SVG. The preview shows this exact string, so what is seen is what is pasted.
 * Every value is escaped; nothing the person typed can become markup.
 */

const IMAGE_SIZE = 72;
const BANNER_WIDTH = 400;

export function escapeHtml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function telHref(phone: string): string {
    return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

function link(href: string, text: string, color: string, extra = ""): string {
    return `<a href="${escapeHtml(href)}" style="color:${color};text-decoration:none;${extra}">${escapeHtml(text)}</a>`;
}

/** Where the link icons are served from. The copied signature always points at enginecv.app. */
export interface RenderOptions {
    iconOrigin?: string;
}

/** A signature's links: a row of icons, the names joined by separators, or icon and name together. */
function linksRow(signature: ResolvedSignature, separator: string, options: RenderOptions): string {
    const { accentColor, linkStyle } = signature.design;
    if (linkStyle === "text") {
        return joined(signature.links.map((entry) => link(entry.href, entry.label, accentColor, "font-weight:bold;")), separator);
    }
    const origin = options.iconOrigin ?? SITE_URL;
    const cells = signature.links.map((entry) => {
        const src = emailIconUrl(origin, linkIconKey(entry.name ?? entry.label, entry.icon), signature.design.iconStyle);
        const image = `<img src="${escapeHtml(src)}" alt="${escapeHtml(entry.label)}" width="${EMAIL_ICON_SIZE}" height="${EMAIL_ICON_SIZE}" style="display:block;width:${EMAIL_ICON_SIZE}px;height:${EMAIL_ICON_SIZE}px;border:0;" />`;
        const iconLink = `<a href="${escapeHtml(entry.href)}" style="text-decoration:none;">${image}</a>`;
        if (linkStyle === "icons") return `<td style="padding:0 6px 0 0;">${iconLink}</td>`;
        return `<td style="padding:0 6px 0 0;">${iconLink}</td><td style="padding:0 14px 0 0;">${link(entry.href, entry.label, accentColor, "font-weight:bold;")}</td>`;
    });
    return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;"><tr>${cells.join("")}</tr></table>`;
}

/** Joins inline items with a thin accent separator. */
function joined(items: string[], accent: string): string {
    return items.join(`<span style="color:${accent};padding:0 6px;">|</span>`);
}

function row(content: string, style = ""): string {
    return `<tr><td style="padding:0;${style}">${content}</td></tr>`;
}

function contactItems(signature: ResolvedSignature, text: string): string[] {
    const { phone, email, website } = signature.details;
    const items: string[] = [];
    if (phone) items.push(link(telHref(phone), phone, text));
    if (email) items.push(link(`mailto:${email}`, email, text));
    if (website) items.push(link(/^https?:\/\//i.test(website) ? website : `https://${website}`, displayUrl(website), text));
    return items;
}

function imageTag(signature: ResolvedSignature): string {
    if (!signature.imageUrl) return "";
    const radius = signature.design.imageShape === "circle" ? "50%" : signature.design.imageShape === "rounded" ? "10px" : "0";
    const alt = signature.details.name || "";
    return `<img src="${escapeHtml(signature.imageUrl)}" alt="${escapeHtml(alt)}" width="${IMAGE_SIZE}" height="${IMAGE_SIZE}" style="display:block;width:${IMAGE_SIZE}px;height:${IMAGE_SIZE}px;border:0;border-radius:${radius};object-fit:cover;" />`;
}

function buttonTag(signature: ResolvedSignature): string {
    if (!signature.button) return "";
    const { accentColor, fontSize } = signature.design;
    // A "bulletproof" button: the colour sits on the cell, so it shows even where the link's padding is ignored.
    return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;"><tr><td style="background:${accentColor};border-radius:6px;padding:0;">`
        + link(signature.button.href, signature.button.label, "#ffffff", `display:inline-block;padding:7px 14px;font-size:${fontSize}px;font-weight:bold;border-radius:6px;`)
        + `</td></tr></table>`;
}

function bannerTag(signature: ResolvedSignature): string {
    if (!signature.bannerUrl) return "";
    const image = `<img src="${escapeHtml(signature.bannerUrl)}" alt="" width="${BANNER_WIDTH}" style="display:block;width:100%;max-width:${BANNER_WIDTH}px;height:auto;border:0;border-radius:6px;" />`;
    return signature.bannerHref ? `<a href="${escapeHtml(signature.bannerHref)}" style="text-decoration:none;">${image}</a>` : image;
}

/** The name, title and contact rows shared by the layouts. */
function identityRows(signature: ResolvedSignature, options: { accentRule: boolean } & RenderOptions): string {
    const { name, title, company, address } = signature.details;
    const { textColor, accentColor, fontSize } = signature.design;
    const muted = mixWithWhite(textColor, 0.35);
    const rows: string[] = [];
    if (name) rows.push(row(escapeHtml(name), `font-size:${fontSize + 4}px;font-weight:bold;color:${textColor};line-height:1.25;`));
    const role = [title, company].filter(Boolean).map(escapeHtml).join(`<span style="color:${muted};"> · </span>`);
    if (role) rows.push(row(role, `color:${muted};padding-top:2px;`));
    if (options.accentRule && (name || role)) {
        rows.push(row(`<div style="width:32px;height:2px;background:${accentColor};font-size:0;line-height:0;">&nbsp;</div>`, "padding:8px 0 8px;"));
    } else if (name || role) {
        rows.push(row("", "padding-top:6px;"));
    }
    const contacts = contactItems(signature, textColor);
    if (contacts.length > 0) rows.push(row(joined(contacts, accentColor)));
    if (address) rows.push(row(escapeHtml(address), `color:${muted};padding-top:2px;`));
    if (signature.links.length > 0) {
        rows.push(row(linksRow(signature, muted, options), "padding-top:8px;"));
    }
    if (signature.button) rows.push(row(buttonTag(signature), "padding-top:10px;"));
    return rows.join("");
}

function footerRows(signature: ResolvedSignature): string {
    const { textColor, fontSize } = signature.design;
    const rows: string[] = [];
    const banner = bannerTag(signature);
    if (banner) rows.push(row(banner, "padding-top:12px;"));
    if (signature.disclaimer) {
        const text = escapeHtml(signature.disclaimer).replace(/\r?\n/g, "<br />");
        rows.push(row(text, `padding-top:12px;font-size:${Math.max(10, fontSize - 3)}px;line-height:1.45;color:${mixWithWhite(textColor, 0.45)};max-width:520px;`));
    }
    return rows.join("");
}

function table(content: string, style: string): string {
    return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;${style}">${content}</table>`;
}

const SERIF = /serif|garamond|georgia|times|merriweather|playfair|lora|baskerville|bodoni|caslon|crimson|libre|roman/i;
const MONO = /mono|code|courier|consol|inconsolata|menlo/i;

/**
 * The font-family for a signature: a mail-safe stack as is, or the chosen font followed by a fallback
 * of the same kind, since most readers do not have it. Only letters, digits, spaces and hyphens of
 * the name are kept, so it cannot break out of the style attribute.
 */
export function fontStackFor(font: string): string {
    if (EMAIL_SAFE_FONTS[font]) return EMAIL_SAFE_FONTS[font];
    const name = font.replace(/[^A-Za-z0-9 \-]/g, "").trim();
    const fallback = MONO.test(name) ? EMAIL_SAFE_FONTS["Courier New"] : SERIF.test(name) && !/sans/i.test(name) ? EMAIL_SAFE_FONTS.Georgia : EMAIL_SAFE_FONTS.Arial;
    return name ? `'${name}', ${fallback}` : fallback;
}

export function renderSignatureHtml(signature: ResolvedSignature, options: RenderOptions = {}): string {
    const { font, fontSize, textColor, accentColor, layout } = signature.design;
    const base = `font-family:${fontStackFor(font)};font-size:${fontSize}px;line-height:1.45;color:${textColor};`;

    let body: string;
    if (layout === "compact") {
        const { name, title, company } = signature.details;
        const lead = [
            name ? `<strong style="color:${textColor};">${escapeHtml(name)}</strong>` : "",
            ...[title, company].filter(Boolean).map(escapeHtml),
            ...contactItems(signature, textColor),
        ].filter(Boolean);
        const rows = [lead.length > 0 ? row(joined(lead, accentColor)) : ""];
        if (signature.links.length > 0) rows.push(row(linksRow(signature, accentColor, options), "padding-top:6px;"));
        if (signature.button) rows.push(row(buttonTag(signature), "padding-top:8px;"));
        body = rows.join("");
    } else if (layout === "sidebar") {
        const image = imageTag(signature);
        const side = image
            ? `<td valign="top" style="padding:0 16px 0 0;width:${IMAGE_SIZE}px;">${image}</td>`
            : "";
        body = row(table(
            `<tr>${side}<td valign="top" style="padding:0 0 0 14px;border-left:2px solid ${accentColor};">${table(identityRows(signature, { accentRule: false, ...options }), "")}</td></tr>`,
            "",
        ));
    } else {
        const image = imageTag(signature);
        body = (image ? row(image, "padding-bottom:10px;") : "") + identityRows(signature, { accentRule: true, ...options });
    }

    return table(body + footerRows(signature), base);
}

/** The signature as plain text, for mail apps (or people) that send without formatting. */
export function renderSignatureText(signature: ResolvedSignature): string {
    const { name, title, company, phone, email, website, address } = signature.details;
    const lines = [
        name,
        [title, company].filter(Boolean).join(", "),
        [phone, email, website ? displayUrl(website) : ""].filter(Boolean).join(" | "),
        address,
        ...signature.links.map((entry) => `${entry.label}: ${entry.href}`),
        signature.button ? `${signature.button.label}: ${signature.button.href}` : "",
    ].filter(Boolean);
    if (signature.disclaimer) lines.push("", signature.disclaimer);
    // No "-- " separator: mail apps that use one add it themselves.
    return lines.join("\n");
}
