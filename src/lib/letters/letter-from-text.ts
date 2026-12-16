import type { LetterFileContent } from "./file-format";

/** One line of a letter read from a PDF, Word or text file. */
export interface TextLine {
    text: string;
    /** True when the line starts a new paragraph. */
    starts: boolean;
}

export interface LetterFromText {
    content: LetterFileContent;
    /** Text with no safe place in the letter: address blocks and the date above it, the signature below it. */
    leftOut: string[];
}

/** Greeting and sign-off wording per language, matched on a line of its own. */
const WORDING: Record<string, { salutation: RegExp; closing: RegExp }> = {
    en: {
        salutation: /^(dear|hello|hi|to whom it may concern|greetings|good (morning|afternoon|day))\b/i,
        closing: /^((with )?(my )?((very )?(kind|best|warm)(est)?|many) (regards|wishes|thanks)|regards|best|(yours )?(sincerely|faithfully|truly|respectfully)( yours)?|thank you|thanks|respectfully)\b/i,
    },
    de: {
        salutation: /^(sehr geehrte|liebe[rs]?|guten (tag|morgen)|hallo)(?!\p{L})/iu,
        closing: /^(mit (freundlichen|besten|herzlichen|lieben) gr(ü|ue)(ß|ss)en|(freundliche|beste|viele|herzliche|liebe) gr(ü|ue)(ß|ss)e|hochachtungsvoll)(?!\p{L})/iu,
    },
    fr: {
        salutation: /^(madame|monsieur|mesdames|messieurs|bonjour|cher|chère|chers|chères)(?!\p{L})/iu,
        closing: /^((bien )?cordialement|sincères salutations|salutations distinguées|respectueusement|(avec mes |mes )?(meilleures|sincères) salutations|(je vous prie|nous vous prions|veuillez|recevez|dans l.attente)(?!\p{L}).*(agréer|recevoir|salutations|sentiments|considération))(?!\p{L})/iu,
    },
    es: {
        salutation: /^(estimad[oa]s?|apreciad[oa]s?|querid[oa]s?|distinguid[oa]s?|a quien corresponda|buen[oa]s (días|tardes))(?!\p{L})/iu,
        closing: /^((muy )?atentamente|(un )?(cordial|atento) saludo|(reciba|reciban) un .*saludo|saludos( cordiales)?|cordialmente)(?!\p{L})/iu,
    },
    bs: {
        salutation: /^(poštovan[iaeo]|cijenjen[iaeo]|dragi|draga|drage|uvaženi)(?!\p{L})/iu,
        closing: /^(s(a)? (velikim |dubokim |dužnim )?(poštovanjem|štovanjem)|srdačan pozdrav|srdačno|lijep pozdrav|lijepi pozdravi)(?!\p{L})/iu,
    },
};

const SUBJECT_LABEL = /^(subject|re|betreff|objet|asunto|predmet)\s*:\s*/i;
/** How an unlabelled subject line starts: "Application for …", "Bewerbung als …". */
const SUBJECT_START = /^(application (for|to|as)|bewerbung|initiativbewerbung|candidature|candidatura|solicitud|prijava (za|na)|motivational letter|motivation letter|cover letter)(?!\p{L})/iu;

const MAX_SHORT_LINE = 100;
const MAX_CLOSING_PARAGRAPH = 320;
const LIST_ITEM = /^(- |\d{1,2}[.)] )/;

/** Bullets become the Markdown the letter editor writes. Soft hyphens only mark where a word may break. */
function clean(text: string): string {
    return text.replace(/­/g, "").replace(/[\s​]+/gu, " ").trim().replace(/^[•●▪◦‣∙·*–]\s+/u, "- ");
}

function languageOf(text: string, part: "salutation" | "closing"): string | null {
    return Object.keys(WORDING).find((language) => WORDING[language][part].test(text)) ?? null;
}

/** A greeting stands alone: "Dear Ms Novak," but not "Dear Ms Novak, I am writing to apply …". */
function isSalutation(line: string): boolean {
    return line.length <= MAX_SHORT_LINE && !/[,:!.]\s+\S+(\s+\S+){3,}/.test(line.replace(/\b(mr|mrs|ms|dr|prof|herr|frau|sr|sra|g|gđa)\.\s/gi, "$1 ")) && languageOf(line, "salutation") !== null;
}

/** Lines as paragraphs. A wrapped line joins the one before it; a list item keeps its own line. */
function toParagraphs(lines: TextLine[]): string[] {
    const paragraphs: string[] = [];
    for (const { text, starts } of lines) {
        const last = paragraphs.length - 1;
        const previous = paragraphs[last];
        const item = LIST_ITEM.test(text);
        if (previous === undefined) paragraphs.push(text);
        else if (item && LIST_ITEM.test(previous.split("\n").at(-1)!)) paragraphs[last] += `\n${text}`;
        else if (starts || item) paragraphs.push(text);
        // A word split at its own hyphen continues without a space.
        else paragraphs[last] += (/\p{L}-$/u.test(previous) && /^\p{Ll}/u.test(text) ? "" : " ") + text;
    }
    return paragraphs;
}

/** Blocks as the file had them, one string per block, lines kept. */
function toBlocks(lines: TextLine[]): string[] {
    const blocks: string[] = [];
    for (const { text, starts } of lines) {
        if (starts || blocks.length === 0) blocks.push(text);
        else blocks[blocks.length - 1] += `\n${text}`;
    }
    return blocks;
}

/**
 * Finds the parts of a letter in its text: subject, greeting, paragraphs and sign-off. Which address is
 * the sender's cannot be told safely, so what stands above the greeting and below the sign-off is
 * reported instead of guessed. Without a greeting every line above the sign-off becomes a paragraph.
 */
export function letterFromText(input: readonly TextLine[]): LetterFromText {
    const lines: TextLine[] = [];
    let pendingStart = true;
    for (const line of input) {
        pendingStart ||= line.starts;
        const text = clean(line.text);
        if (!text) {
            pendingStart = true;
            continue;
        }
        lines.push({ text, starts: pendingStart });
        pendingStart = false;
    }

    const greetingAt = lines.findIndex((line) => isSalutation(line.text));
    const head = lines.slice(0, Math.max(greetingAt, 0));
    let body = lines.slice(greetingAt + 1);
    const salutation = greetingAt === -1 ? "" : lines[greetingAt].text;

    let subject = "";
    const labelled = head.findIndex((line) => SUBJECT_LABEL.test(line.text));
    const subjectAt = labelled !== -1 ? labelled : head.findLastIndex((line) => SUBJECT_START.test(line.text));
    if (subjectAt !== -1) {
        let end = subjectAt + 1;
        while (end < head.length && !head[end].starts) end += 1;
        subject = head.slice(subjectAt, end).map((line) => line.text).join(" ").replace(SUBJECT_LABEL, "");
        if (head[end]) head[end] = { ...head[end], starts: true };
        head.splice(subjectAt, end - subjectAt);
    } else if (salutation && body[0] && SUBJECT_LABEL.test(body[0].text)) {
        // English letters may put "Re: …" under the greeting.
        subject = body[0].text.replace(SUBJECT_LABEL, "");
        body = body.slice(1);
    }
    if (body[0]) body[0] = { ...body[0], starts: true };

    let closing = "";
    let tail: TextLine[] = [];
    const closingAt = body.findLastIndex((line, index) => {
        if (index === 0 || !languageOf(line.text, "closing")) return false;
        const rest = body.slice(index + 1).findIndex((next) => next.starts);
        const own = body.slice(index, rest === -1 ? undefined : index + 1 + rest).map((each) => each.text).join(" ");
        // "Thank you for your time." is a sentence, not a sign-off; the French formula is a long one.
        const alone = line.starts || /[.!?]$/.test(body[index - 1].text);
        const short = /^[^.!?]*[,!]?$/.test(line.text) && line.text.split(" ").length <= 6;
        return (alone && short) || (line.starts && WORDING.fr.closing.test(own) && own.length <= MAX_CLOSING_PARAGRAPH && own.length > 50);
    });
    if (closingAt !== -1) {
        let end = closingAt + 1;
        // Only the French formula runs over several lines; after a short sign-off comes the name.
        if (body[closingAt].text.length > 50) while (end < body.length && !body[end].starts) end += 1;
        closing = body.slice(closingAt, end).map((line) => line.text).join(" ");
        tail = body.slice(end);
        body = body.slice(0, closingAt);
    }

    const language = languageOf(salutation, "salutation") ?? languageOf(closing, "closing");
    return {
        content: { ...(language ? { language } : {}), subject, salutation, paragraphs: toParagraphs(body), closing },
        leftOut: [...toBlocks(head), ...toBlocks(tail)],
    };
}
