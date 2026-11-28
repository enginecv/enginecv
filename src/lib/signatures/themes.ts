import { signatureDesignSchema, type BlockPlacement, type SignatureBlock, type SignatureDesign } from "./design";

/**
 * Designed starting points. Each sets the whole look (layout, card, fonts, colours, block settings);
 * picking one never changes the person's details, links or images. Every theme keeps text readable
 * on its card (checked in themes.unit.test.ts).
 */

type ThemeInput = Omit<Partial<SignatureDesign>, "blocks" | "card" | "header" | "details" | "divider" | "image" | "links"> & {
    order?: SignatureBlock[];
    /** Blocks placed in the second column, for two-column themes. */
    second?: SignatureBlock[];
    hide?: SignatureBlock[];
    card?: Partial<SignatureDesign["card"]>;
    header?: Partial<SignatureDesign["header"]>;
    details?: Partial<Omit<SignatureDesign["details"], "letters">>;
    divider?: Partial<SignatureDesign["divider"]>;
    image?: Partial<SignatureDesign["image"]>;
    links?: Partial<SignatureDesign["links"]>;
};

const ALL: SignatureBlock[] = ["image", "header", "divider", "details", "links", "button"];

function theme(id: string, input: ThemeInput): { id: string; design: SignatureDesign } {
    const { order = ALL, second = [], hide = [], ...rest } = input;
    const blocks: BlockPlacement[] = [...order, ...ALL.filter((block) => !order.includes(block))].map((block) => ({
        id: block,
        column: second.includes(block) ? 1 : 0,
        hidden: hide.includes(block),
    }));
    return { id, design: signatureDesignSchema.parse({ ...rest, theme: id, blocks }) };
}

export const SIGNATURE_THEMES = [
    theme("clean", {
        accentColor: "#2563eb",
        divider: { style: "thin", length: "short" },
        details: { layout: "inline" },
        links: { style: "icons", iconColor: "brand", iconShape: "circle" },
    }),
    theme("studio", {
        columns: 2, second: ["header", "divider", "details", "links", "button"], valign: "middle",
        card: { background: "#f1f5f9", padding: 20, radius: 14 },
        accentColor: "#0f766e", textColor: "#0f172a",
        image: { shape: "rounded", size: 84 },
        divider: { style: "none" },
        details: { layout: "stacked", labels: "icon" },
        links: { style: "icons", iconColor: "mono", iconShape: "rounded", iconSize: 24 },
    }),
    theme("midnight", {
        columns: 2, second: ["header", "divider", "details", "links", "button"], valign: "middle", columnDivider: true,
        card: { background: "#111827", padding: 22, radius: 14 },
        textColor: "#f3f4f6", accentColor: "#fbbf24",
        image: { shape: "circle", size: 76 },
        divider: { style: "none" },
        details: { layout: "stacked", labels: "letter" },
        links: { style: "icons", iconColor: "light", iconShape: "circle" },
    }),
    theme("coral", {
        align: "center",
        card: { background: "#fff1f2", padding: 24, radius: 16 },
        textColor: "#1f2937", accentColor: "#e11d48",
        image: { shape: "circle", size: 80 },
        divider: { style: "thick", length: "short" },
        details: { layout: "inline" },
        links: { style: "icons", iconColor: "brand", iconShape: "rounded" },
    }),
    theme("minimal", {
        order: ["header", "details", "links", "button"], hide: ["image", "divider"],
        accentColor: "#64748b", textColor: "#111827",
        header: { layout: "inline" },
        details: { layout: "inline" },
        links: { style: "text" },
    }),
    theme("executive", {
        font: "Georgia", accentColor: "#1e3a8a", textColor: "#111827",
        order: ["header", "divider", "details", "links", "image", "button"], hide: ["image"],
        divider: { style: "thin", length: "long" },
        details: { layout: "stacked", labels: "letter" },
        links: { style: "icons", iconColor: "mono", iconShape: "square", iconSize: 20 },
    }),
    theme("sunrise", {
        columns: 2, order: ["header", "divider", "details", "links", "button", "image"], second: ["image"], valign: "middle",
        card: { background: "#fef3c7", padding: 20, radius: 16 },
        textColor: "#292524", accentColor: "#b45309",
        image: { shape: "rounded", size: 88 },
        divider: { style: "thick", length: "short" },
        details: { layout: "stacked", labels: "none" },
        links: { style: "icons", iconColor: "brand", iconShape: "square" },
    }),
    theme("forest", {
        card: { background: "#ecfdf5", padding: 20, radius: 12 },
        textColor: "#052e16", accentColor: "#047857",
        image: { shape: "circle", size: 64 },
        divider: { style: "thin", length: "long" },
        details: { layout: "stacked", labels: "icon" },
        links: { style: "both", iconColor: "mono", iconShape: "circle", iconSize: 20 },
    }),
    theme("bold", {
        columns: 2, second: ["header", "divider", "details", "links", "button"], valign: "top",
        card: { background: "#1d4ed8", padding: 22, radius: 12 },
        textColor: "#ffffff", accentColor: "#bfdbfe",
        image: { shape: "portrait", size: 72 },
        divider: { style: "thick", length: "short" },
        details: { layout: "stacked", labels: "none" },
        links: { style: "icons", iconColor: "light", iconShape: "none" },
    }),
    theme("typewriter", {
        font: "Courier New", textColor: "#111111", accentColor: "#111111",
        order: ["header", "divider", "details", "links", "button"], hide: ["image"],
        divider: { style: "thick", length: "long" },
        details: { layout: "stacked", labels: "letter" },
        links: { style: "icons", iconColor: "mono", iconShape: "none", iconSize: 20 },
    }),
] as const;

export type SignatureThemeId = (typeof SIGNATURE_THEMES)[number]["id"];

/**
 * A design with a theme applied: the theme's look, with what belongs to the person kept (their fonts
 * only when the theme sets none, and the detail letters they typed).
 */
export function applyTheme(current: SignatureDesign, themeId: string): SignatureDesign {
    const found = SIGNATURE_THEMES.find((entry) => entry.id === themeId);
    if (!found) return current;
    return { ...found.design, details: { ...found.design.details, letters: current.details.letters } };
}
