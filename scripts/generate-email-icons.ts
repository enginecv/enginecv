/**
 * Writes the link icons email signatures use, as PNGs in public/email-icons/<version>/<key>.png.
 * Mail apps show neither SVG nor icon fonts, so a signature links to these images on enginecv.app.
 * Each is the icon the editor shows (one resolver: src/lib/icons/link-icons.ts), white on a circle of
 * its brand colour, or on slate for a generic icon; dark on a light brand colour.
 *
 * Run after adding icons: npx tsx scripts/generate-email-icons.ts
 * Uses Next's sharp (a dependency of next) to rasterise, so nothing new is installed.
 */
import { mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { contrastRatio } from "@/lib/signatures/color";
import { allLinkIcons, EMAIL_ICON_SIZE, EMAIL_ICON_VERSION } from "@/lib/icons/link-icons";

const sharp = createRequire(require.resolve("next/package.json"))("sharp") as (input: Buffer) => { png: (options: object) => { toBuffer: () => Promise<Buffer> } };

const SCALE = 2;
const SIZE = EMAIL_ICON_SIZE * SCALE;
const GLYPH = Math.round(SIZE * 0.52);
const GENERIC = "#475569";

function glyphSvg(markup: string, color: string): string {
    // The icon's own root, sized and placed inside the circle; its colour made explicit.
    const offset = (SIZE - GLYPH) / 2;
    return markup
        .replace(/currentColor/g, color)
        .replace(/^<svg([^>]*)>/, (_, attrs: string) => `<svg${attrs.replace(/\s(width|height|class|style|role|aria-hidden)="[^"]*"/g, "")} x="${offset}" y="${offset}" width="${GLYPH}" height="${GLYPH}">`);
}

async function main() {
    const dir = path.join(process.cwd(), "public", "email-icons", EMAIL_ICON_VERSION);
    mkdirSync(dir, { recursive: true });
    for (const file of readdirSync(dir)) rmSync(path.join(dir, file));
    const icons = allLinkIcons();
    for (const { key, Comp, hex } of icons) {
        const background = hex && /^#[0-9a-f]{6}$/i.test(hex) ? hex : GENERIC;
        const foreground = contrastRatio(background, "#ffffff") >= 2.2 ? "#ffffff" : "#111111";
        const inner = renderToStaticMarkup(createElement(Comp));
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}"><circle cx="${SIZE / 2}" cy="${SIZE / 2}" r="${SIZE / 2}" fill="${background}"/>${glyphSvg(inner, foreground)}</svg>`;
        const png = await sharp(Buffer.from(svg)).png({ compressionLevel: 9, palette: true }).toBuffer();
        writeFileSync(path.join(dir, `${key}.png`), png);
    }
    console.log(`Wrote ${icons.length} icons to ${path.relative(process.cwd(), dir)}`);
}

void main();
