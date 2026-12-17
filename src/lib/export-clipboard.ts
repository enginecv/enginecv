import type { DocumentModel } from "./document-model";
import { toHtmlFragment } from "./export-html-fragment";
import { toPlainText } from "./export-plaintext";

export type ClipboardResult = "rich" | "plain";

/** The browser refused clipboard access (permission denied or no user gesture). */
export class ClipboardDeniedError extends Error {
    constructor(cause?: unknown) {
        super("Clipboard access denied");
        this.name = "ClipboardDeniedError";
        this.cause = cause;
    }
}

function isPermissionError(error: unknown): boolean {
    return error instanceof Error && (error.name === "NotAllowedError" || error.name === "SecurityError");
}

/**
 * Copying on plain http, where browsers leave out `navigator.clipboard` (a self-hosted copy on a home
 * network). Deprecated, but the only way there. Returns false when the browser refuses.
 */
function copyWithoutClipboardApi(payload: Record<string, string>): boolean {
    if (typeof document === "undefined" || typeof document.execCommand !== "function") return false;
    let copied = false;
    const fill = (event: ClipboardEvent) => {
        if (!event.clipboardData) return;
        // Ahead of the page's own copy handlers.
        event.stopImmediatePropagation();
        event.preventDefault();
        for (const [type, text] of Object.entries(payload)) event.clipboardData.setData(type, text);
        copied = true;
    };
    window.addEventListener("copy", fill, true);
    try {
        return document.execCommand("copy") && copied;
    } finally {
        window.removeEventListener("copy", fill, true);
    }
}

/**
 * Copies the resume as rich HTML plus plain text, falling back to plain text
 * where `ClipboardItem` is missing or rejects. Both payloads are serialized
 * before the first await: Safari drops the user gesture across async gaps.
 */
export async function copyResumeToClipboard(model: DocumentModel, accentColor?: string): Promise<ClipboardResult> {
    const plain = toPlainText(model);
    const html = toHtmlFragment(model, accentColor);
    const clipboard = typeof navigator !== "undefined" ? navigator.clipboard : undefined;

    if (!clipboard) {
        if (copyWithoutClipboardApi({ "text/html": html, "text/plain": plain })) return "rich";
        throw new ClipboardDeniedError();
    }

    if (typeof ClipboardItem !== "undefined" && typeof clipboard.write === "function") {
        try {
            await clipboard.write([
                new ClipboardItem({
                    "text/html": new Blob([html], { type: "text/html" }),
                    "text/plain": new Blob([plain], { type: "text/plain" }),
                }),
            ]);
            return "rich";
        } catch (error) {
            if (isPermissionError(error)) throw new ClipboardDeniedError(error);
            // Some engines reject mixed payloads; plain text still helps.
        }
    }

    try {
        await clipboard.writeText(plain);
        return "plain";
    } catch (error) {
        throw new ClipboardDeniedError(error);
    }
}

/**
 * Copies an already serialized payload (plain text, Markdown or HTML source) as
 * `text/plain` only. Pass a promise for text that takes time to build (the
 * self-contained HTML): a promised `ClipboardItem` blob keeps the user gesture
 * in Safari, which drops it across an await. Engines without promised items
 * wait for the text first, which Chromium and Firefox allow.
 */
export async function copyTextToClipboard(text: string | Promise<string>): Promise<void> {
    const clipboard = typeof navigator !== "undefined" ? navigator.clipboard : undefined;
    if (!clipboard) {
        if (copyWithoutClipboardApi({ "text/plain": await text })) return;
        throw new ClipboardDeniedError();
    }

    if (typeof text !== "string" && typeof ClipboardItem !== "undefined" && typeof clipboard.write === "function") {
        const promised = text.then((value) => new Blob([value], { type: "text/plain" }));
        try {
            await clipboard.write([new ClipboardItem({ "text/plain": promised })]);
            return;
        } catch (error) {
            // A failure to build the text is the caller's error, not a clipboard denial.
            await promised;
            if (isPermissionError(error)) throw new ClipboardDeniedError(error);
            // Engine without promised items: fall through and write the text.
        }
    }

    try {
        await clipboard.writeText(await text);
    } catch (error) {
        throw new ClipboardDeniedError(error);
    }
}
