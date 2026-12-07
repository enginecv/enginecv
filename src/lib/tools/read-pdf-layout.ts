import { readFileBytes } from "@/lib/import/read-file";
import type { PdfPageLayout } from "./ats-check";

/** Larger files are almost always scans; a text CV is well under this. */
export const MAX_ATS_PDF_BYTES = 10 * 1024 * 1024;
/** Pages read for the checks. Longer files are still counted. */
const MAX_PAGES_READ = 10;

export type PdfReadFailure = "not-pdf" | "encrypted" | "unreadable";

export class PdfReadError extends Error {
    constructor(readonly failure: PdfReadFailure) {
        super(failure);
        this.name = "PdfReadError";
    }
}

export interface PdfLayout {
    pages: PdfPageLayout[];
    pageCount: number;
}

/** Reads the text layer of a PDF in the browser. The file never leaves the device. */
export async function readPdfLayout(file: File): Promise<PdfLayout> {
    const bytes = await readFileBytes(file);
    if (new TextDecoder().decode(bytes.subarray(0, 1024)).indexOf("%PDF-") === -1) throw new PdfReadError("not-pdf");

    // pdf.js is large: load it only when a file is actually checked.
    const { getDocumentProxy } = await import("unpdf");
    let pdf: Awaited<ReturnType<typeof getDocumentProxy>>;
    try {
        pdf = await getDocumentProxy(bytes);
    } catch (error) {
        throw new PdfReadError(error instanceof Error && error.name === "PasswordException" ? "encrypted" : "unreadable");
    }

    try {
        const pages: PdfPageLayout[] = [];
        for (let number = 1; number <= Math.min(pdf.numPages, MAX_PAGES_READ); number++) {
            const page = await pdf.getPage(number);
            const [left, bottom] = page.view;
            const viewport = page.getViewport({ scale: 1 });
            const content = await page.getTextContent();
            pages.push({
                width: viewport.width,
                height: viewport.height,
                items: content.items.flatMap((item) => {
                    if (!("str" in item)) return [];
                    const [, , c, d, x, y] = item.transform as number[];
                    return [{ text: item.str, x: x - left, y: y - bottom, width: item.width, height: item.height || Math.hypot(c, d) }];
                }),
            });
        }
        return { pages, pageCount: pdf.numPages };
    } catch {
        throw new PdfReadError("unreadable");
    } finally {
        void pdf.loadingTask.destroy();
    }
}
