/**
 * Writes the link icons email signatures use, as PNGs in public/email-icons/<version>/<colour>-<shape>/<key>.png.
 * Mail apps show neither SVG nor icon fonts, so a signature links to these images on enginecv.app.
 * Each is the icon the editor shows (one resolver: src/lib/icons/link-icons.ts), in every set:
 *   brand-<shape>  white on the brand colour (slate for a generic icon; dark on a light colour)
 *   mono-<shape>   white on slate
 *   light-<shape>  dark on white, for dark cards
 *   <colour>-none  the glyph alone, in the brand colour, dark grey or white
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
import { allLinkIcons, EMAIL_ICON_COLORS, EMAIL_ICON_SHAPES, EMAIL_ICON_VERSION, type EmailIconColor, type EmailIconShape } from "@/lib/icons/link-icons";

const sharp = createRequire(require.resolve("next/package.json"))("sharp") as (input: Buffer) => { png: (options: object) => { toBuffer: () => Promise<Buffer> } };

// Drawn at twice the largest size a signature shows (28px), so every size stays sharp.
const SIZE = 56;
const GLYPH = Math.round(SIZE * 0.52);
/** Without a shape the glyph fills more of the square, to read at the same weight. */
const BARE_GLYPH = Math.round(SIZE * 0.8);
const SLATE = "#475569";
const DARK = "#374151";
const INK = "#111827";

function glyphSvg(markup: string, color: string, glyph: number): string {
    // The icon's own root, sized and placed in the square; its colour made explicit.
    const offset = (SIZE - glyph) / 2;
    return markup
        .replace(/currentColor/g, color)
        .replace(/^<svg([^>]*)>/, (_, attrs: string) => `<svg${attrs.replace(/\s(width|height|class|style|role|aria-hidden)="[^"]*"/g, "")} x="${offset}" y="${offset}" width="${glyph}" height="${glyph}">`);
}

function shapeSvg(shape: EmailIconShape, fill: string): string {
    if (shape === "circle") return `<circle cx="${SIZE / 2}" cy="${SIZE / 2}" r="${SIZE / 2}" fill="${fill}"/>`;
    const radius = shape === "rounded" ? Math.round(SIZE * 0.24) : Math.round(SIZE * 0.04);
    return `<rect width="${SIZE}" height="${SIZE}" rx="${radius}" fill="${fill}"/>`;
}

function iconSvg(inner: string, hex: string | null, color: EmailIconColor, shape: EmailIconShape): string {
    const open = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}">`;
    const brand = hex && /^#[0-9a-f]{6}$/i.test(hex) ? hex : SLATE;
    if (shape === "none") return `${open}${glyphSvg(inner, color === "brand" ? brand : color === "light" ? "#ffffff" : DARK, BARE_GLYPH)}</svg>`;
    const fill = color === "brand" ? brand : color === "light" ? "#ffffff" : SLATE;
    const foreground = contrastRatio(fill, "#ffffff") >= 2.2 ? "#ffffff" : INK;
    return `${open}${shapeSvg(shape, fill)}${glyphSvg(inner, foreground, GLYPH)}</svg>`;
}

async function main() {
    const root = path.join(process.cwd(), "public", "email-icons", EMAIL_ICON_VERSION);
    rmSync(root, { recursive: true, force: true });
    const icons = allLinkIcons().map((icon) => ({ ...icon, markup: renderToStaticMarkup(createElement(icon.Comp)) }));
    for (const color of EMAIL_ICON_COLORS) {
        for (const shape of EMAIL_ICON_SHAPES) {
            const dir = path.join(root, `${color}-${shape}`);
            mkdirSync(dir, { recursive: true });
            for (const { key, markup, hex } of icons) {
                const png = await sharp(Buffer.from(iconSvg(markup, hex, color, shape))).png({ compressionLevel: 9, palette: true }).toBuffer();
                writeFileSync(path.join(dir, `${key}.png`), png);
            }
        }
    }
    console.log(`Wrote ${icons.length} icons in ${EMAIL_ICON_COLORS.length * EMAIL_ICON_SHAPES.length} sets to ${path.relative(process.cwd(), root)}`);
}

void main();
