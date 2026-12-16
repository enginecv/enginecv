import { unzipSync } from "fflate";
import { readEditablePdf } from "@/lib/editable-pdf";
import { parseEuropassFile } from "@/lib/import/europass/file";
import { readFileBytes } from "@/lib/import/read-file";
import { pageLines } from "@/lib/tools/ats-check";
import { PdfReadError, readPdfLayout, type PdfLayout } from "@/lib/tools/read-pdf-layout";
import { LETTER_FORMAT, parseFormat } from "@/lib/workspace/format-version";
import { parseLetterText, type LetterFileContent } from "./file-format";
import { letterFromText, type TextLine } from "./letter-from-text";

/** Reads a letter from a file, in the browser: EngineCV letter JSON, PDF, Word (.docx) or text. */

export const LETTER_FILE_ACCEPT = ".pdf,.docx,.txt,.md,.json";

const MAX_LETTER_FILE_BYTES = 10 * 1024 * 1024;
/** Word's text part of a letter is far below this; it stops a crafted file from unpacking into gigabytes. */
const MAX_WORD_XML_BYTES = 20 * 1024 * 1024;
/** Around ten full pages. */
const MAX_LETTER_CHARACTERS = 40_000;

export type LetterReadFailure =
    /** Not a type a letter can be read from. */
    | "unsupported"
    /** A CV or a file the CV import reads, such as a LinkedIn archive. */
    | "cv-file"
    /** No text inside, as in a scanned PDF. */
    | "no-text"
    | "encrypted"
    | "too-long"
    | "unreadable";

export class LetterReadError extends Error {
    constructor(readonly code: LetterReadFailure) {
        super(code);
        this.name = "LetterReadError";
    }
}

export interface LetterFileRead {
    content: LetterFileContent;
    /** Text the file had that the letter does not get; see `letterFromText`. */
    leftOut: string[];
}

/** True for a letter saved by EngineCV or written by an agent in that format. */
export function isLetterDocument(value: unknown): boolean {
    if (typeof value !== "object" || value === null) return false;
    const { format, paragraphs, basics } = value as Record<string, unknown>;
    const family = parseFormat(format)?.family;
    return family ? family === parseFormat(LETTER_FORMAT)!.family : Array.isArray(paragraphs) && basics === undefined;
}

function parseJson(text: string): unknown {
    try {
        return JSON.parse(text.replace(/^﻿/, ""));
    } catch {
        return undefined;
    }
}

export function isLetterJson(text: string): boolean {
    return isLetterDocument(parseJson(text));
}

/** Text files from Windows are not always UTF-8. */
function decodeText(bytes: Uint8Array): string {
    if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder("utf-16le").decode(bytes);
    if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder("utf-16be").decode(bytes);
    try {
        return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
        return new TextDecoder("windows-1252").decode(bytes);
    }
}

function fromJson(text: string): LetterFileRead {
    if (!isLetterJson(text)) throw new LetterReadError(parseJson(text) === undefined ? "unreadable" : "cv-file");
    const parsed = parseLetterText(text);
    if (!parsed.ok) throw new LetterReadError("unreadable");
    return { content: parsed.content, leftOut: [] };
}

/** Blank lines separate paragraphs; a file without any has one paragraph per line. */
function textLines(text: string): TextLine[] {
    const lines = text.trim().split(/\r\n?|\n/);
    const blankLines = lines.some((line) => !line.trim());
    return lines.map((line, index) => ({ text: line, starts: !blankLines || index === 0 || !lines[index - 1].trim() }));
}

/** The exported Markdown sets the subject in bold and ends address lines with two spaces. */
function markdownLines(text: string): TextLine[] {
    return textLines(text).map((line) => ({ ...line, text: line.text.trim().replace(/^#+\s+/, "").replace(/^\*\*([^*]+)\*\*$/, "$1") }));
}

const WORD_NAMESPACE = "http://schemas.openxmlformats.org/wordprocessingml/2006/main";

function wordLines(bytes: Uint8Array): TextLine[] {
    const documentPart = "word/document.xml";
    let size = 0;
    const xml = unzipSync(bytes, {
        filter: (part) => {
            if (part.name !== documentPart) return false;
            size = part.originalSize;
            return size <= MAX_WORD_XML_BYTES;
        },
    })[documentPart];
    if (size > MAX_WORD_XML_BYTES) throw new LetterReadError("too-long");
    if (!xml) throw new LetterReadError("unreadable");

    const parsed = new DOMParser().parseFromString(new TextDecoder().decode(xml), "application/xml");
    if (parsed.getElementsByTagName("parsererror").length > 0) throw new LetterReadError("unreadable");

    const lines: TextLine[] = [];
    for (const paragraph of Array.from(parsed.getElementsByTagNameNS(WORD_NAMESPACE, "p"))) {
        let text = "";
        const walk = (node: Element) => {
            for (const child of Array.from(node.children)) {
                // Text boxes hold paragraphs of their own, and "Fallback" repeats them for old versions.
                if (child.localName === "p" || child.localName === "del" || child.localName === "Fallback") continue;
                if (child.localName === "t") text += child.textContent ?? "";
                else if (child.localName === "tab") text += " ";
                else if (child.localName === "br" || child.localName === "cr") text += "\n";
                else if (child.localName === "noBreakHyphen") text += "-";
                else if (child.localName !== "pPr") walk(child);
            }
        };
        if (paragraph.closest("Fallback")) continue;
        walk(paragraph);
        const properties = Array.from(paragraph.children).find((child) => child.localName === "pPr");
        const listed = Array.from(properties?.children ?? []).some((child) => child.localName === "numPr");
        text.split("\n").forEach((line, index) => lines.push({ text: index === 0 && listed && line.trim() ? `- ${line}` : line, starts: index === 0 }));
    }
    return lines;
}

/** A PDF has no paragraphs, only lines at positions: a wider gap, an indent or a short last line ends one. */
export function pdfLines({ pages }: Pick<PdfLayout, "pages">): TextLine[] {
    const result: TextLine[] = [];
    for (const page of pages) {
        const lines = pageLines(page);
        if (lines.length === 0) continue;
        const steps = lines.slice(1)
            .map((line, index) => (lines[index].y - line.y) / Math.max(line.height, 1))
            .filter((step) => step >= 0.9 && step <= 2.4)
            .sort((a, b) => a - b);
        // Wrapped lines have the smallest steps on the page.
        const lineStep = steps[Math.floor(steps.length / 4)] ?? 1.4;
        const left = Math.min(...lines.map((line) => line.left));
        const right = Math.max(...lines.map((line) => line.right));

        lines.forEach((line, index) => {
            const previous = lines[index - 1];
            const sentenceEnded = /[.!?:]["”»)]?$/u.test((previous?.text ?? result.at(-1)?.text ?? "").trim());
            let starts = true;
            if (previous) {
                const step = (previous.y - line.y) / Math.max(line.height, previous.height, 1);
                const indented = line.left > left + line.height * 0.8 && previous.left <= left + 1 && sentenceEnded;
                const short = previous.right < right - (right - left) * 0.2;
                // Browsers draw list bullets as shapes, so a list is only a run of short indented lines.
                const listed = line.left > left + line.height && Math.abs(line.left - previous.left) < 1;
                starts = step < 0 || step > lineStep * 1.25 || indented || (short && (sentenceEnded || listed));
            } else if (result.length > 0) {
                starts = sentenceEnded;
            }
            result.push({ text: line.text, starts });
        });
    }
    return result;
}

async function fromPdf(file: File): Promise<LetterFileRead> {
    let layout: PdfLayout;
    try {
        layout = await readPdfLayout(file);
    } catch (error) {
        throw new LetterReadError(error instanceof PdfReadError && error.failure === "encrypted" ? "encrypted" : "unreadable");
    }
    // Damaged CV data is still a CV.
    if (await readEditablePdf(file).catch(() => "") !== null) throw new LetterReadError("cv-file");
    if (await parseEuropassFile(file).then(() => true, () => false)) throw new LetterReadError("cv-file");
    if (layout.pageCount > layout.pages.length) throw new LetterReadError("too-long");
    return fromLines(pdfLines(layout));
}

function fromLines(lines: TextLine[]): LetterFileRead {
    const characters = lines.reduce((sum, line) => sum + line.text.trim().length, 0);
    if (characters === 0) throw new LetterReadError("no-text");
    if (characters > MAX_LETTER_CHARACTERS) throw new LetterReadError("too-long");
    return letterFromText(lines);
}

/** Throws a `LetterReadError` saying why a file cannot be used. Nothing is saved and nothing is uploaded. */
export async function readLetterFile(file: File): Promise<LetterFileRead> {
    if (file.size > MAX_LETTER_FILE_BYTES) throw new LetterReadError("too-long");
    const extension = /\.([a-z0-9]+)$/i.exec(file.name)?.[1].toLowerCase();
    try {
        if (extension === "pdf") return withTitle(await fromPdf(file), file.name);
        if (extension === "docx") return withTitle(fromLines(wordLines(await readFileBytes(file))), file.name);
        if (extension === "json") return fromJson(decodeText(await readFileBytes(file)));
        if (extension === "txt" || extension === "md") {
            const text = decodeText(await readFileBytes(file));
            // An AI answer is often saved as text.
            if (isLetterJson(text)) return fromJson(text);
            return withTitle(fromLines(extension === "md" ? markdownLines(text) : textLines(text)), file.name);
        }
    } catch (error) {
        throw error instanceof LetterReadError ? error : new LetterReadError("unreadable");
    }
    throw new LetterReadError(/^(zip|csv|xml)$/.test(extension ?? "") ? "cv-file" : "unsupported");
}

/**
 * True when a file is clearly a cover letter: EngineCV's own letter file, or a text with a greeting and
 * a sign-off or subject. A CV has no greeting, so anything less certain is left to the CV import.
 */
export async function isLetterFile(file: File): Promise<boolean> {
    try {
        const { content } = await readLetterFile(file);
        return /\.json$/i.test(file.name) || Boolean(content.format || (content.salutation && (content.closing || content.subject)));
    } catch {
        return false;
    }
}

/** The file name is the best name there is for a letter that has none, and shows which file it came from. */
function withTitle(read: LetterFileRead, fileName: string): LetterFileRead {
    return { ...read, content: { title: fileName.replace(/\.[^.]+$/, "").trim(), ...read.content } };
}
