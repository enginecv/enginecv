/**
 * Writes the link icons email signatures use, as PNGs in public/email-icons/<version>/<style>/<key>.png.
 * Mail apps show neither SVG nor icon fonts, so a signature links to these images on enginecv.app.
 * Each is the icon the editor shows (one resolver: src/lib/icons/link-icons.ts), in every style:
 *   brand              white on a circle of its brand colour (slate for a generic icon; dark on a light colour)
 *   monochrome         a dark grey glyph on transparent
 *   monochrome-circle  white on a slate circle
 *
 * Run after adding icons: npx tsx scripts/generate-email-icons.ts
 * Uses Next's sharp (a dependency of next) to rasterise, so nothing new is installed.
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { contrastRatio } from "@/lib/signatures/color";
import { allLinkIcons, EMAIL_ICON_SIZE, EMAIL_ICON_STYLES, EMAIL_ICON_VERSION, type EmailIconStyle } from "@/lib/icons/link-icons";

const sharp = createRequire(require.resolve("next/package.json"))("sharp") as (input: Buffer) => { png: (options: object) => { toBuffer: () => Promise<Buffer> } };

const SCALE = 2;
const SIZE = EMAIL_ICON_SIZE * SCALE;
const GLYPH = Math.round(SIZE * 0.52);
/** Without a circle the glyph fills more of the square, to read at the same weight. */
const BARE_GLYPH = Math.round(SIZE * 0.8);
const GENERIC = "#475569";
const MONO = "#374151";

function glyphSvg(markup: string, color: string, glyph: number): string {
    // The icon's own root, sized and placed in the square; its colour made explicit.
    const offset = (SIZE - glyph) / 2;
    return markup
        .replace(/currentColor/g, color)
        .replace(/^<svg([^>]*)>/, (_, attrs: string) => `<svg${attrs.replace(/\s(width|height|class|style|role|aria-hidden)="[^"]*"/g, "")} x="${offset}" y="${offset}" width="${glyph}" height="${glyph}">`);
}

function iconSvg(inner: string, hex: string | null, style: EmailIconStyle): string {
    const open = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">`;
    const circle = (fill: string) => `<circle cx="${SIZE / 2}" cy="${SIZE / 2}" r="${SIZE / 2}" fill="${fill}"/>`;
    if (style === "monochrome") return `${open}${glyphSvg(inner, MONO, BARE_GLYPH)}</svg>`;
    if (style === "monochrome-circle") return `${open}${circle(GENERIC)}${glyphSvg(inner, "#ffffff", GLYPH)}</svg>`;
    const background = hex && /^#[0-9a-f]{6}$/i.test(hex) ? hex : GENERIC;
    const foreground = contrastRatio(background, "#ffffff") >= 2.2 ? "#ffffff" : "#111111";
    return `${open}${circle(background)}${glyphSvg(inner, foreground, GLYPH)}</svg>`;
}

async function main() {
    const root = path.join(process.cwd(), "public", "email-icons", EMAIL_ICON_VERSION);
    rmSync(root, { recursive: true, force: true });
    const icons = allLinkIcons();
    for (const style of EMAIL_ICON_STYLES) {
        const dir = path.join(root, style);
        mkdirSync(dir, { recursive: true });
        for (const { key, Comp, hex } of icons) {
            const svg = iconSvg(renderToStaticMarkup(createElement(Comp)), hex, style);
            const png = await sharp(Buffer.from(svg)).png({ compressionLevel: 9, palette: true }).toBuffer();
            writeFileSync(path.join(dir, `${key}.png`), png);
        }
    }
    console.log(`Wrote ${icons.length} icons in ${EMAIL_ICON_STYLES.length} styles to ${path.relative(process.cwd(), root)}`);
}

void main();
