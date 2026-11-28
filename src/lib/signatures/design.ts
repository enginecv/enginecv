import { z } from "zod";
import { EMAIL_ICON_COLORS, EMAIL_ICON_SHAPES } from "@/lib/icons/link-icons";

/**
 * How a signature looks: blocks placed in one or two columns, an optional card behind them, and each
 * block's own settings. Themes are complete sets of these values (see themes.ts); every value can be
 * changed after picking one.
 */

const HEX = /^#[0-9a-f]{6}$/i;
const hex = (fallback: string) => z.string().regex(HEX).catch(fallback).default(fallback);

/** The blocks a signature is made of. The banner and disclaimer always run full width below them. */
export const SIGNATURE_BLOCKS = ["image", "header", "details", "divider", "links", "button"] as const;
export type SignatureBlock = (typeof SIGNATURE_BLOCKS)[number];

export const blockPlacementSchema = z.object({
    id: z.enum(SIGNATURE_BLOCKS),
    /** 0: the first (or only) column, 1: the second. */
    column: z.union([z.literal(0), z.literal(1)]).default(0),
    hidden: z.boolean().default(false),
});
export type BlockPlacement = z.infer<typeof blockPlacementSchema>;

export const DEFAULT_BLOCKS: BlockPlacement[] = [
    { id: "image", column: 0, hidden: false },
    { id: "header", column: 0, hidden: false },
    { id: "divider", column: 0, hidden: false },
    { id: "details", column: 0, hidden: false },
    { id: "links", column: 0, hidden: false },
    { id: "button", column: 0, hidden: false },
];

/** Every block exactly once, in the stored order, with any missing block added at the end. */
function normalizeBlocks(blocks: BlockPlacement[]): BlockPlacement[] {
    const seen = new Set<SignatureBlock>();
    const kept = blocks.filter((block) => !seen.has(block.id) && seen.add(block.id));
    return [...kept, ...DEFAULT_BLOCKS.filter((block) => !seen.has(block.id))];
}

export const ALIGNMENTS = ["left", "center", "right"] as const;
export const VERTICAL_ALIGNMENTS = ["top", "middle", "bottom"] as const;
export const ARRANGEMENTS = ["stacked", "inline"] as const;
export const DETAIL_LABELS = ["none", "icon", "letter"] as const;
export const DIVIDER_STYLES = ["none", "thin", "thick"] as const;
export const DIVIDER_LENGTHS = ["short", "long"] as const;
export const IMAGE_SHAPES = ["circle", "rounded", "square", "portrait"] as const;
export type ImageShape = (typeof IMAGE_SHAPES)[number];
/** How links show: their icons (images hosted on enginecv.app), their names, or both. */
export const LINK_STYLES = ["icons", "text", "both"] as const;
export const ICON_SIZES = [20, 24, 28] as const;

export const signatureDesignSchema = z.object({
    /** The theme the design started from, for the gallery to mark; "" once none applies. */
    theme: z.string().default(""),
    columns: z.union([z.literal(1), z.literal(2)]).default(1),
    blocks: z.array(blockPlacementSchema).default(DEFAULT_BLOCKS).transform(normalizeBlocks),
    align: z.enum(ALIGNMENTS).default("left"),
    /** Where the two columns meet each other's height. */
    valign: z.enum(VERTICAL_ALIGNMENTS).default("middle"),
    /** An accent rule between the two columns. */
    columnDivider: z.boolean().default(false),
    card: z.object({
        /** "" for no card. */
        background: z.string().regex(HEX).or(z.literal("")).catch("").default(""),
        padding: z.number().int().min(0).max(40).catch(20).default(20),
        radius: z.number().int().min(0).max(24).catch(12).default(12),
    }).prefault({}),
    /** A font family name, from the app's shared font picker. */
    font: z.string().trim().min(1).max(80).catch("Arial").default("Arial"),
    /** The name's font; "" for the same as the rest. */
    nameFont: z.string().trim().max(80).catch("").default(""),
    /** Body text size in px; the name is drawn larger. */
    fontSize: z.number().int().min(11).max(16).catch(13).default(13),
    textColor: hex("#1f2933"),
    accentColor: hex("#2563eb"),
    header: z.object({ layout: z.enum(ARRANGEMENTS).default("stacked") }).prefault({}),
    details: z.object({
        layout: z.enum(ARRANGEMENTS).default("inline"),
        labels: z.enum(DETAIL_LABELS).default("none"),
        letters: z.object({
            phone: z.string().max(3).default("P"),
            email: z.string().max(3).default("E"),
            website: z.string().max(3).default("W"),
            address: z.string().max(3).default("A"),
        }).prefault({}),
    }).prefault({}),
    divider: z.object({
        style: z.enum(DIVIDER_STYLES).default("thin"),
        length: z.enum(DIVIDER_LENGTHS).default("short"),
    }).prefault({}),
    image: z.object({
        shape: z.enum(IMAGE_SHAPES).default("circle"),
        /** Width in px; a portrait image is half again as tall. */
        size: z.number().int().min(48).max(120).catch(72).default(72),
    }).prefault({}),
    links: z.object({
        style: z.enum(LINK_STYLES).default("icons"),
        iconColor: z.enum(EMAIL_ICON_COLORS).default("brand"),
        iconShape: z.enum(EMAIL_ICON_SHAPES).default("circle"),
        iconSize: z.union(ICON_SIZES.map((size) => z.literal(size)) as [z.ZodLiteral<20>, z.ZodLiteral<24>, z.ZodLiteral<28>]).catch(24).default(24),
    }).prefault({}),
});
export type SignatureDesign = z.infer<typeof signatureDesignSchema>;

/** Font keys stored before signatures shared the app's font picker. */
const LEGACY_FONT_KEYS: Record<string, string> = {
    arial: "Arial", verdana: "Verdana", tahoma: "Tahoma", trebuchet: "Trebuchet MS",
    georgia: "Georgia", times: "Times New Roman", courier: "Courier New",
};

const LEGACY_ICON_STYLES: Record<string, { iconColor: string; iconShape: string }> = {
    brand: { iconColor: "brand", iconShape: "circle" },
    monochrome: { iconColor: "mono", iconShape: "none" },
    "monochrome-circle": { iconColor: "mono", iconShape: "circle" },
};

/**
 * Reads a design saved before blocks existed (a fixed `layout` and flat settings) as the blocks and
 * settings that draw it the same way. Anything already in the current shape passes through.
 */
export function migrateDesign(value: unknown): unknown {
    if (!value || typeof value !== "object") return value;
    const old = value as Record<string, unknown>;
    const font = typeof old.font === "string" ? LEGACY_FONT_KEYS[old.font] ?? old.font : old.font;
    if (!("layout" in old) || "blocks" in old) return { ...old, font };
    const { layout, imageShape, linkStyle, iconStyle, ...rest } = old;
    const icons = LEGACY_ICON_STYLES[String(iconStyle)] ?? LEGACY_ICON_STYLES.brand;
    const links = { style: linkStyle ?? "icons", ...icons };
    const image = { shape: imageShape ?? "circle" };
    const shown = (id: SignatureBlock, column: 0 | 1 = 0, hidden = false) => ({ id, column, hidden });
    if (layout === "sidebar") {
        return {
            ...rest, font, links, image, columns: 2, columnDivider: true, valign: "top",
            blocks: [shown("image", 0), shown("header", 1), shown("divider", 1, true), shown("details", 1), shown("links", 1), shown("button", 1)],
        };
    }
    if (layout === "compact") {
        return {
            ...rest, font, links, image, header: { layout: "inline" }, details: { layout: "inline" },
            blocks: [shown("header"), shown("details"), shown("links"), shown("button"), shown("image", 0, true), shown("divider", 0, true)],
        };
    }
    return { ...rest, font, links, image };
}
