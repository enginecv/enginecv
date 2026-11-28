import { emailIconUrl, linkIconKey } from "@/lib/icons/link-icons";
import { SITE_URL } from "@/lib/site";
import { contrastRatio, mixWithWhite } from "./color";
import type { SignatureBlock, SignatureDesign } from "./design";
import type { ResolvedSignature } from "./resolve";
import { displayUrl } from "./resolve";
import { EMAIL_SAFE_FONTS } from "./schema";

export { mixWithWhite };

/**
 * Email HTML for a signature: tables and inline styles only, since mail apps drop <style> blocks,
 * flexbox, web fonts and SVG. The preview shows this exact string, so what is seen is what is pasted.
 * Every value is escaped; nothing the person typed can become markup. Colours and sizes come from the
 * design schema, which only admits hex colours and bounded numbers.
 */

const BANNER_WIDTH = 480;

export function escapeHtml(value: string): string {
    return value
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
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

/** Where the link icons are served from. The copied signature always points at enginecv.app. */
export interface RenderOptions {
    iconOrigin?: string;
}

interface Context {
    signature: ResolvedSignature;
    design: SignatureDesign;
    muted: string;
    origin: string;
}

function telHref(phone: string): string {
    return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

function link(href: string, text: string, color: string, extra = ""): string {
    return `<a href="${escapeHtml(href)}" style="color:${color};text-decoration:none;${extra}">${escapeHtml(text)}</a>`;
}

function table(content: string, style = "", align?: string): string {
    const alignAttr = align && align !== "left" ? ` align="${align}"` : "";
    return `<table role="presentation" cellpadding="0" cellspacing="0" border="0"${alignAttr} style="border-collapse:collapse;${style}">${content}</table>`;
}

/** One row of a column; its text follows the signature's alignment. */
function row(content: string, ctx: Context, style = ""): string {
    return `<tr><td align="${ctx.design.align}" style="padding:0;text-align:${ctx.design.align};${style}">${content}</td></tr>`;
}

/** Joins inline items with a thin separator. */
function joined(items: string[], color: string): string {
    return items.join(`<span style="color:${color};padding:0 6px;">|</span>`);
}

function iconImage(ctx: Context, key: string, alt: string, size: number): string {
    const { iconColor, iconShape } = ctx.design.links;
    const src = emailIconUrl(ctx.origin, key, iconColor, iconShape);
    return `<img src="${escapeHtml(src)}" alt="${escapeHtml(alt)}" width="${size}" height="${size}" style="display:block;width:${size}px;height:${size}px;border:0;" />`;
}

function imageBlock(ctx: Context): string {
    const { imageUrl, details } = ctx.signature;
    if (!imageUrl) return "";
    const { shape, size } = ctx.design.image;
    const height = shape === "portrait" ? Math.round(size * 1.5) : size;
    const radius = shape === "circle" ? "50%" : shape === "square" ? "0" : "10px";
    const image = `<img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(details.name)}" width="${size}" height="${height}" style="display:block;width:${size}px;height:${height}px;border:0;border-radius:${radius};object-fit:cover;" />`;
    return row(table(`<tr><td>${image}</td></tr>`, "", ctx.design.align), ctx, "padding-bottom:10px;");
}

function headerBlock(ctx: Context): string {
    const { name, title, company } = ctx.signature.details;
    const { textColor, fontSize, nameFont, header } = ctx.design;
    const nameStyle = `font-size:${fontSize + 5}px;font-weight:bold;color:${textColor};line-height:1.25;${nameFont ? `font-family:${fontStackFor(nameFont)};` : ""}`;
    const role = [title, company].filter(Boolean).map(escapeHtml).join(`<span style="color:${ctx.muted};"> · </span>`);
    if (!name && !role) return "";
    if (header.layout === "inline") {
        const parts = [name ? `<span style="${nameStyle}">${escapeHtml(name)}</span>` : "", role ? `<span style="color:${ctx.muted};">${role}</span>` : ""].filter(Boolean);
        return row(joined(parts, ctx.design.accentColor), ctx, "padding-bottom:4px;");
    }
    return (name ? row(escapeHtml(name), ctx, nameStyle) : "") + (role ? row(role, ctx, `color:${ctx.muted};padding-top:2px;`) : "") + row("", ctx, "padding-bottom:6px;");
}

const DETAIL_ICONS: Record<"phone" | "email" | "website" | "address", string> = {
    phone: "lucide-phone",
    email: "lucide-mail",
    website: "lucide-globe",
    address: "lucide-map-pin",
};

function detailsBlock(ctx: Context): string {
    const { phone, email, website, address } = ctx.signature.details;
    const { textColor, accentColor, fontSize, details } = ctx.design;
    const items: { key: keyof typeof DETAIL_ICONS; html: string }[] = [];
    if (phone) items.push({ key: "phone", html: link(telHref(phone), phone, textColor) });
    if (email) items.push({ key: "email", html: link(`mailto:${email}`, email, textColor) });
    if (website) items.push({ key: "website", html: link(/^https?:\/\//i.test(website) ? website : `https://${website}`, displayUrl(website), textColor) });
    if (address) items.push({ key: "address", html: `<span style="color:${ctx.muted};">${escapeHtml(address)}</span>` });
    if (items.length === 0) return "";

    const iconSize = Math.max(14, fontSize + 2);
    const label = (key: keyof typeof DETAIL_ICONS) => {
        if (details.labels === "letter" && details.letters[key].trim()) {
            return `<span style="color:${accentColor};font-weight:bold;">${escapeHtml(details.letters[key].trim())}</span>&nbsp;&nbsp;`;
        }
        if (details.labels === "icon") return iconImage(ctx, DETAIL_ICONS[key], "", iconSize);
        return "";
    };

    if (details.layout === "inline") {
        const parts = items.map((item) => details.labels === "icon"
            ? table(`<tr><td style="padding-right:5px;">${label(item.key)}</td><td>${item.html}</td></tr>`, "display:inline-table;vertical-align:middle;")
            : `${label(item.key)}${item.html}`);
        return row(joined(parts, accentColor), ctx, "padding-bottom:4px;");
    }
    return items.map((item) => {
        const content = details.labels === "icon"
            ? table(`<tr><td style="padding:0 7px 0 0;vertical-align:middle;">${label(item.key)}</td><td style="vertical-align:middle;">${item.html}</td></tr>`, "", ctx.design.align)
            : `${label(item.key)}${item.html}`;
        return row(content, ctx, "padding-bottom:3px;");
    }).join("");
}

function dividerBlock(ctx: Context): string {
    const { style, length } = ctx.design.divider;
    if (style === "none") return "";
    const height = style === "thick" ? 3 : 1;
    const width = length === "short" ? "width:40px;" : "width:100%;";
    const rule = `<div style="${width}height:${height}px;background:${ctx.design.accentColor};font-size:0;line-height:0;">&nbsp;</div>`;
    const placed = length === "short" ? table(`<tr><td>${rule}</td></tr>`, "", ctx.design.align) : rule;
    return row(placed, ctx, "padding:6px 0 10px;");
}

function linksBlock(ctx: Context): string {
    const { links } = ctx.signature;
    if (links.length === 0) return "";
    const { style, iconSize } = ctx.design.links;
    const accent = ctx.design.accentColor;
    if (style === "text") {
        return row(joined(links.map((entry) => link(entry.href, entry.label, accent, "font-weight:bold;")), ctx.muted), ctx, "padding:4px 0;");
    }
    const cells = links.map((entry) => {
        const icon = `<a href="${escapeHtml(entry.href)}" style="text-decoration:none;">${iconImage(ctx, linkIconKey(entry.name ?? entry.label, entry.icon), entry.label, iconSize)}</a>`;
        if (style === "icons") return `<td style="padding:0 6px 0 0;">${icon}</td>`;
        return `<td style="padding:0 6px 0 0;">${icon}</td><td style="padding:0 14px 0 0;">${link(entry.href, entry.label, accent, "font-weight:bold;")}</td>`;
    });
    return row(table(`<tr>${cells.join("")}</tr>`, "", ctx.design.align), ctx, "padding:6px 0 4px;");
}

function buttonBlock(ctx: Context): string {
    const { button } = ctx.signature;
    if (!button) return "";
    const { accentColor, fontSize } = ctx.design;
    // A "bulletproof" button: the colour sits on the cell, so it shows even where the link's padding is ignored.
    // The label is white or near-black, whichever reads on the accent.
    const labelColor = contrastRatio(accentColor, "#ffffff") >= 3 ? "#ffffff" : "#111827";
    const cell = `<tr><td style="background:${accentColor};border-radius:6px;padding:0;">${link(button.href, button.label, labelColor, `display:inline-block;padding:7px 14px;font-size:${fontSize}px;font-weight:bold;border-radius:6px;`)}</td></tr>`;
    return row(table(cell, "border-collapse:separate;", ctx.design.align), ctx, "padding-top:10px;");
}

const BLOCK_RENDERERS: Record<SignatureBlock, (ctx: Context) => string> = {
    image: imageBlock,
    header: headerBlock,
    details: detailsBlock,
    divider: dividerBlock,
    links: linksBlock,
    button: buttonBlock,
};

function column(ctx: Context, index: 0 | 1): string {
    const { blocks, columns } = ctx.design;
    return blocks
        .filter((block) => !block.hidden && (columns === 1 ? true : block.column === index))
        .map((block) => BLOCK_RENDERERS[block.id](ctx))
        .join("");
}

function footer(ctx: Context): string {
    const { bannerUrl, bannerHref, disclaimer } = ctx.signature;
    const rows: string[] = [];
    if (bannerUrl) {
        const image = `<img src="${escapeHtml(bannerUrl)}" alt="" width="${BANNER_WIDTH}" style="display:block;width:100%;max-width:${BANNER_WIDTH}px;height:auto;border:0;border-radius:6px;" />`;
        rows.push(row(bannerHref ? `<a href="${escapeHtml(bannerHref)}" style="text-decoration:none;">${image}</a>` : image, ctx, "padding-top:14px;"));
    }
    if (disclaimer) {
        const text = escapeHtml(disclaimer).replace(/\r?\n/g, "<br />");
        rows.push(row(text, ctx, `padding-top:12px;font-size:${Math.max(10, ctx.design.fontSize - 3)}px;line-height:1.45;color:${mixWithWhite(ctx.design.textColor, 0.45)};max-width:520px;`));
    }
    return rows.join("");
}

export function renderSignatureHtml(signature: ResolvedSignature, options: RenderOptions = {}): string {
    const design = signature.design;
    const ctx: Context = { signature, design, muted: mixWithWhite(design.textColor, 0.35), origin: options.iconOrigin ?? SITE_URL };
    const base = `font-family:${fontStackFor(design.font)};font-size:${design.fontSize}px;line-height:1.45;color:${design.textColor};`;

    let body: string;
    if (design.columns === 2) {
        const left = column(ctx, 0);
        const right = column(ctx, 1);
        const divider = design.columnDivider ? `border-left:2px solid ${design.accentColor};padding-left:16px;` : "";
        const cells = [
            left ? `<td valign="${design.valign}" style="vertical-align:${design.valign};padding:0 ${right ? 16 : 0}px 0 0;">${table(left)}</td>` : "",
            right ? `<td valign="${design.valign}" style="vertical-align:${design.valign};${left ? divider : ""}">${table(right)}</td>` : "",
        ].join("");
        body = `<tr><td align="${design.align}" style="padding:0;">${table(`<tr>${cells}</tr>`, "", design.align)}</td></tr>`;
    } else {
        body = column(ctx, 0);
    }
    const inner = table(body + footer(ctx), base, design.align);

    const { background, padding, radius } = design.card;
    if (!background) return inner;
    return table(`<tr><td bgcolor="${background}" style="background:${background};padding:${padding}px;border-radius:${radius}px;">${inner}</td></tr>`, `${base}border-collapse:separate;`, design.align);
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
