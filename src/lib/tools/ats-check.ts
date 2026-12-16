/**
 * ATS readability checks on the text layer of a PDF CV.
 *
 * Applicant tracking systems read the text a PDF carries, in the order the file
 * stores it, not what the page looks like. These checks look at that text and
 * its positions, the same raw material a parser gets. They are deterministic
 * rules, not a score: each one names a concrete problem a parser is known to
 * trip on.
 */

/** One run of text as a PDF stores it. Coordinates are PDF points, y grows upwards. */
export interface PdfTextItem {
    text: string;
    x: number;
    y: number;
    width: number;
    /** Font size, in points. */
    height: number;
}

export interface PdfPageLayout {
    width: number;
    height: number;
    /** In the order the file stores them, which is the order a parser reads. */
    items: PdfTextItem[];
}

export type AtsCheckStatus = "pass" | "warn" | "fail";

export type AtsCheckId = "text" | "contact" | "sections" | "layout" | "dates" | "symbols" | "spacing" | "length";

export type AtsSection = "experience" | "education" | "skills";

export interface AtsCheck {
    id: AtsCheckId;
    status: AtsCheckStatus;
    /** Values for the check's message. */
    values?: Record<string, string | number>;
    /** Which of a status's messages applies, when it has more than one. */
    reason?: string;
    /** Sections the CV has no recognisable heading for ("sections" only). */
    missing?: AtsSection[];
}

export interface AtsReport {
    checks: AtsCheck[];
    /** The text a parser reads, line by line in file order. */
    text: string;
    pageCount: number;
    wordCount: number;
}

/** Below this, the PDF is treated as a scan or an image: there is nothing to check. */
export const MIN_READABLE_WORDS = 100;
const MAX_PAGES = 2;

export interface Line {
    text: string;
    /** Baseline of the line and its font size, in points from the bottom of the page. */
    y: number;
    height: number;
    left: number;
    right: number;
    pageWidth: number;
}

/** Joins items into lines in file order: a new line starts where the baseline moves. */
export function pageLines(page: PdfPageLayout): Line[] {
    const lines: Line[] = [];
    let current: PdfTextItem[] = [];

    const flush = () => {
        const parts = current.filter((item) => item.text.trim() !== "").sort((a, b) => a.x - b.x);
        current = [];
        if (parts.length === 0) return;
        let text = parts[0].text;
        for (let i = 1; i < parts.length; i++) {
            const previous = parts[i - 1];
            const gap = parts[i].x - (previous.x + previous.width);
            // Runs that touch belong to one word; any visible gap is a space.
            const joiner = gap > Math.max(previous.height, 1) * 0.15 && !text.endsWith(" ") && !parts[i].text.startsWith(" ") ? " " : "";
            text += joiner + parts[i].text;
        }
        const last = parts[parts.length - 1];
        lines.push({
            text: text.replace(/\s+/g, " ").trim(),
            y: parts[0].y,
            height: Math.max(...parts.map((part) => part.height)),
            left: parts[0].x,
            right: last.x + last.width,
            pageWidth: page.width,
        });
    };

    for (const item of page.items) {
        const anchor = current[0];
        if (anchor && Math.abs(item.y - anchor.y) > Math.max(anchor.height, item.height, 2) * 0.5) flush();
        current.push(item);
    }
    flush();
    return lines;
}

function countWords(text: string): number {
    return text.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
}

// Headings a parser maps to the three sections every CV has, in the five UI languages.
const SECTION_HEADINGS: Record<AtsSection, string[]> = {
    experience: [
        "experience", "work experience", "professional experience", "relevant experience", "employment", "employment history", "work history", "career history",
        "berufserfahrung", "berufliche erfahrung", "beruflicher werdegang", "werdegang", "praxiserfahrung", "berufspraxis",
        "radno iskustvo", "iskustvo", "profesionalno iskustvo",
        "experiencia", "experiencia laboral", "experiencia profesional",
        "expérience", "expériences", "expérience professionnelle", "expériences professionnelles", "parcours professionnel",
    ],
    education: [
        "education", "academic background", "education and training",
        "ausbildung", "bildung", "bildungsweg", "schulbildung", "studium", "aus- und weiterbildung", "schul- und berufsausbildung",
        "obrazovanje", "obrazovanje i osposobljavanje",
        "educación", "formación", "formación académica",
        "formation", "formations", "éducation", "parcours académique",
    ],
    skills: [
        "skills", "technical skills", "key skills", "core skills", "competencies", "core competencies", "expertise",
        "kenntnisse", "fähigkeiten", "kompetenzen", "fachkenntnisse", "edv-kenntnisse", "it-kenntnisse", "fähigkeiten und kenntnisse",
        "vještine", "vjestine", "kompetencije", "znanja i vještine",
        "habilidades", "competencias", "aptitudes", "conocimientos",
        "compétences", "compétences techniques", "savoir-faire",
    ],
};

// What may follow a heading on the same line: "Skills & Interests", "Bildung / Weiterbildung".
const HEADING_JOINERS = [" & ", " and ", " und ", " i ", " y ", " et ", " / ", " | ", ", "];

function normalizeHeading(text: string): string {
    return text.normalize("NFC").toLocaleLowerCase().replace(/[:.\s]+$/u, "").replace(/\s+/g, " ").trim();
}

function headingSection(line: string): AtsSection | undefined {
    const normalized = normalizeHeading(line);
    if (countWords(normalized) > 6) return undefined;
    for (const [section, headings] of Object.entries(SECTION_HEADINGS) as [AtsSection, string[]][]) {
        for (const heading of headings) {
            if (normalized === heading) return section;
            if (HEADING_JOINERS.some((joiner) => normalized.startsWith(heading + joiner))) return section;
        }
    }
    return undefined;
}

const EMAIL = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}-]+(?:\.[\p{L}\p{N}-]+)*\.\p{L}{2,}/u;
const PHONE_CANDIDATE = /(?:\+|\(\+?)?\d[\d\s().\/-]{6,}\d/g;

/** True when a run of digits reads as a phone number, not a date or a date range. */
function looksLikePhone(candidate: string): boolean {
    const groups = candidate.split(/\D+/).filter(Boolean);
    const digits = groups.join("").length;
    if (digits < 8 || digits > 15) return false;
    const dateLike = groups.every((group) => group.length <= 2 || /^(?:19|20)\d{2}$/.test(group));
    return !dateLike;
}

// Month names and their usual abbreviations, as stems, in the five UI languages.
const MONTH_STEMS = [
    "jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec",
    "mär", "mai", "okt", "dez",
    "janv", "févr", "fév", "avr", "juil", "aoû", "déc",
    "ene", "abr", "ago", "dic",
    "maj", "avg", "okt",
];
const NAMED_DATE = new RegExp(`(?<![\\p{L}])(?:${MONTH_STEMS.join("|")})[\\p{L}]*\\.?\\s+(?:19|20)\\d{2}\\b`, "giu");
const NUMERIC_DATE = /(?<![\d.\/-])(?:0?[1-9]|1[0-2])[./-](?:19|20)\d{2}\b/g;
const YEAR = /(?<!\d)(?:19|20)\d{2}(?!\d)/g;

// Private-use code points are where icon fonts put their glyphs; U+FFFD marks a glyph the PDF could not map to text.
const UNREADABLE = /[\uE000-\uF8FF\uFFFD]|[\u{F0000}-\u{10FFFF}]/gu;

/** Four or more single letters in a row: "E X P E R I E N C E". */
const LETTER_SPACED = /(?:^|\s)(?:\p{L}\s){3,}\p{L}(?=\s|$)/u;

/** Share of lines that start well into the page, beside other text, and are not centred. */
function sideBySideLines(lines: Line[]): { count: number; share: number } {
    const body = lines.filter((line) => {
        const center = (line.left + line.right) / 2;
        return Math.abs(center - line.pageWidth / 2) > line.pageWidth * 0.05;
    });
    if (body.length === 0) return { count: 0, share: 0 };
    const offset = body.filter((line) => line.left > line.pageWidth * 0.35).length;
    return { count: offset, share: offset / body.length };
}

/** `pageCount` is the file's page count when only the first pages were read. */
export function checkAtsReadability(pages: PdfPageLayout[], pageCount = pages.length): AtsReport {
    const linesByPage = pages.map(pageLines);
    const lines = linesByPage.flat();
    const text = linesByPage.map((page) => page.map((line) => line.text).join("\n")).join("\n\n");
    const wordCount = countWords(text);

    if (wordCount < MIN_READABLE_WORDS) {
        return { checks: [{ id: "text", status: "fail", values: { words: wordCount } }], text, pageCount, wordCount };
    }

    const checks: AtsCheck[] = [{ id: "text", status: "pass", values: { words: wordCount } }];

    const hasEmail = EMAIL.test(text);
    const hasPhone = (text.match(PHONE_CANDIDATE) ?? []).some(looksLikePhone);
    checks.push({ id: "contact", status: !hasEmail ? "fail" : hasPhone ? "pass" : "warn" });

    const found = new Set(lines.map((line) => headingSection(line.text)).filter((section): section is AtsSection => section !== undefined));
    const missing = (Object.keys(SECTION_HEADINGS) as AtsSection[]).filter((section) => !found.has(section));
    checks.push({ id: "sections", status: missing.length === 0 ? "pass" : missing.length === 3 ? "fail" : "warn", missing });

    const sideBySide = sideBySideLines(lines);
    const columns = sideBySide.count >= 5 && sideBySide.share >= 0.15;
    checks.push({ id: "layout", status: columns ? "warn" : "pass", values: { lines: sideBySide.count } });

    const named = text.match(NAMED_DATE)?.length ?? 0;
    const numeric = text.match(NUMERIC_DATE)?.length ?? 0;
    const years = text.match(YEAR)?.length ?? 0;
    const dateReason = years === 0 ? "none" : named > 0 && numeric > 0 ? "mixed" : undefined;
    checks.push({ id: "dates", status: dateReason ? "warn" : "pass", reason: dateReason, values: { named, numeric, years } });

    const unreadable = text.match(UNREADABLE)?.length ?? 0;
    checks.push({ id: "symbols", status: unreadable > 0 ? "warn" : "pass", values: { count: unreadable } });

    const spaced = lines.find((line) => LETTER_SPACED.test(line.text));
    checks.push({ id: "spacing", status: spaced ? "warn" : "pass", values: spaced ? { example: spaced.text.slice(0, 60) } : undefined });

    checks.push({ id: "length", status: pageCount > MAX_PAGES ? "warn" : "pass", values: { pages: pageCount } });

    return { checks, text, pageCount, wordCount };
}
