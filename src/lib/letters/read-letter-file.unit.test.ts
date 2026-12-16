import { strToU8, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { candidateXml, europassPdf } from "@/lib/import/europass/__fixtures__/europass-fixtures";
import { readSourceFile } from "@/lib/import/read-source";
import { createQaFullResume } from "@/lib/qa/sample-resumes";
import { makeCv, makeLetter } from "../../../test/setup/letter-fixtures";
import { buildLetterDocx } from "./export-docx";
import { toLetterMarkdown, toLetterPlainText } from "./export-text";
import { letterFileText } from "./file-format";
import { readLetterFile, pdfLines } from "./read-letter-file";
import { resolveLetter } from "./resolve";

const textFile = (text: string | Uint8Array<ArrayBuffer>, name = "letter.txt") => new File([text], name);
const wordFile = (body: string) => new File([zipSync({
    "word/document.xml": strToU8(`<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"><w:body>${body}</w:body></w:document>`),
}) as Uint8Array<ArrayBuffer>], "letter.docx");
const p = (text: string, properties = "") => `<w:p>${properties}<w:r><w:t xml:space="preserve">${text}</w:t></w:r></w:p>`;

const LETTERS: [language: string, head: string, salutation: string, subject: string, closing: string][] = [
    ["en", "Acme Ltd\n1 High Street", "Dear Ms Novak,", "Application for Designer", "Kind regards,"],
    ["de", "Acme GmbH\nHauptstr. 1\n10115 Berlin", "Sehr geehrte Frau Dr. Müller,", "Bewerbung als Designerin", "Mit freundlichen Grüßen"],
    ["fr", "Acme SARL\n75001 Paris", "Madame, Monsieur,", "Candidature au poste de designer", "Je vous prie d'agréer, Madame, Monsieur, l'expression de mes salutations distinguées."],
    ["es", "Acme S.L.\nMadrid", "Estimados señores:", "Candidatura para diseñadora", "Un cordial saludo,"],
    ["bs", "Acme d.o.o.\nSarajevo", "Poštovana gospođo Hodžić,", "Prijava za radno mjesto dizajnera", "Srdačan pozdrav,"],
];

describe("readLetterFile", () => {
    it.each(LETTERS)("finds the parts of a letter in %s", async (language, head, salutation, subject, closing) => {
        const text = [head, "18. 11. 2026", subject, salutation, "First paragraph that\nwraps.", "- one\n- two", "Last paragraph.", closing, "Amina Hodzic"].join("\r\n\r\n");
        const { content, leftOut } = await readLetterFile(textFile(text, "Acme letter.txt"));
        expect(content).toEqual({ title: "Acme letter", language, subject, salutation, closing, paragraphs: ["First paragraph that wraps.", "- one\n- two", "Last paragraph."] });
        expect(leftOut).toEqual([head, "18. 11. 2026", "Amina Hodzic"]);
    });

    it("keeps every word of a text that is not laid out like a letter", async () => {
        const { content, leftOut } = await readLetterFile(textFile("Dear team, I am writing because your work matters to me.\n\nThank you for reading this far.\n\nAmina"));
        expect(content.paragraphs).toEqual(["Dear team, I am writing because your work matters to me.", "Thank you for reading this far.", "Amina"]);
        expect(content).toMatchObject({ salutation: "", closing: "", subject: "" });
        expect(leftOut).toEqual([]);
    });

    it("takes a labelled subject, also from under the greeting", async () => {
        expect((await readLetterFile(textFile("Betreff: Ihre Anzeige\n\nHallo Herr Kaya,\n\nText."))).content.subject).toBe("Ihre Anzeige");
        expect((await readLetterFile(textFile("Dear Sir or Madam,\n\nRe: Post 12\n\nText."))).content).toMatchObject({ subject: "Post 12", paragraphs: ["Text."] });
    });

    it("reads text files Windows saved in other encodings", async () => {
        const paragraphs = async (bytes: number[]) => (await readLetterFile(textFile(new Uint8Array(bytes)))).content.paragraphs;
        expect(await paragraphs([0x47, 0x72, 0xfc, 0xdf, 0x65])).toEqual(["Grüße"]);
        expect(await paragraphs([0xff, 0xfe, 0x47, 0, 0xfc, 0])).toEqual(["Gü"]);
    });

    it("reads back what the app exports as JSON, text, Markdown and Word", async () => {
        const letter = makeLetter({ subject: "Application for Designer", paragraphs: [{ id: "a", markdown: "I design **systems**.", prompt: "" }, { id: "b", markdown: "- one\n- two", prompt: "" }], recipient: { name: "Ms Novak", address: "1 High Street" } });
        const resolved = resolveLetter(letter, makeCv());

        const json = await readLetterFile(textFile(letterFileText(letter, { hideContact: false }), "x.json"));
        expect(json.content).toMatchObject({ subject: letter.subject, company: "Acme", recipient: letter.recipient, paragraphs: ["I design **systems**.", "- one\n- two"] });

        const expected = { subject: letter.subject, salutation: letter.salutation, closing: letter.closing };
        const plain = await readLetterFile(textFile(toLetterPlainText(resolved)));
        expect(plain.content).toMatchObject({ ...expected, paragraphs: ["I design systems.", "- one\n- two"] });
        const markdown = await readLetterFile(textFile(toLetterMarkdown(resolved), "x.md"));
        expect(markdown.content).toMatchObject({ ...expected, paragraphs: ["I design **systems**.", "- one\n- two"] });
        const { blob } = await buildLetterDocx(resolved, { includePhoto: false });
        const word = await readLetterFile(new File([blob], "x.docx"));
        expect(word.content).toMatchObject({ ...expected, paragraphs: ["I design systems.", "- one\n- two"] });
        expect(word.leftOut.join("\n")).toContain("1 High Street");
    });

    it("leaves out deleted text and repeated text boxes of a Word file", async () => {
        const list = "<w:pPr><w:numPr/></w:pPr>";
        const { content } = await readLetterFile(wordFile([
            p("Dear team,"),
            `<w:p><w:r><w:t>Kept</w:t></w:r><w:del><w:r><w:delText>gone</w:delText><w:t>gone</w:t></w:r></w:del><w:r><w:tab/><w:t>text.</w:t></w:r></w:p>`,
            `<w:p><w:r><mc:AlternateContent><mc:Choice>${p("Box.")}</mc:Choice><mc:Fallback>${p("Box.")}</mc:Fallback></mc:AlternateContent></w:r></w:p>`,
            p("one", list), p("two", list),
        ].join("")));
        expect(content.paragraphs).toEqual(["Kept text.", "Box.", "- one\n- two"]);
    });

    it("says why a file cannot be used", async () => {
        const code = async (file: File) => readLetterFile(file).then(() => "ok", (error) => error.code);
        expect(await code(textFile("x", "letter.odt"))).toBe("unsupported");
        expect(await code(textFile(JSON.stringify(createQaFullResume()), "cv.json"))).toBe("cv-file");
        expect(await code(textFile("First Name", "Profile.csv"))).toBe("cv-file");
        expect(await code(new File([new Uint8Array(europassPdf(candidateXml()))], "europass.pdf"))).toBe("cv-file");
        expect(await code(textFile("{ broken", "letter.json"))).toBe("unreadable");
        expect(await code(textFile(" \n ", "letter.txt"))).toBe("no-text");
        expect(await code(textFile("word ".repeat(20_000)))).toBe("too-long");
        expect(await code(textFile("not a zip", "letter.docx"))).toBe("unreadable");
        expect(await code(textFile("not a pdf", "letter.pdf"))).toBe("unreadable");
        // A size in the archive far above any letter: refused before unpacking.
        expect(await code(new File([zipSync({ "word/document.xml": new Uint8Array(21 * 1024 * 1024) }) as Uint8Array<ArrayBuffer>], "bomb.docx"))).toBe("too-long");
    });

    it("the CV import recognises letters, whatever their type, and leaves everything else alone", async () => {
        const code = (text: string, name: string) => readSourceFile(textFile(text, name)).then(() => "ok", (error) => error.code);
        expect(await code("Dear Ms Novak,\n\nMy text.\n\nKind regards,\n\nAmina", "letter.txt")).toBe("letter-file");
        expect(await code("Dear Ms Novak,\n\nNo sign-off here.", "note.txt")).toBe("unsupported");
        expect(await code(JSON.stringify(createQaFullResume()), "cv.json")).toBe("ok");
        await expect(readSourceFile(wordFile(p("Liebe Frau Kaya,") + p("Text.") + p("Viele Grüße")))).rejects.toMatchObject({ code: "letter-file" });
        await expect(readSourceFile(wordFile(p("Amina Hodzic") + p("Experience")))).rejects.toMatchObject({ code: "unsupported" });
        await expect(readSourceFile(textFile(letterFileText(makeLetter(), { hideContact: false }), "letter.json"))).rejects.toMatchObject({ code: "letter-file" });
    });
});

describe("pdfLines", () => {
    const page = (lines: [text: string, y: number, width: number, x?: number][]) => ({
        width: 595, height: 842,
        items: lines.map(([text, y, width, x = 70]) => ({ text, x, y, width, height: 11 })),
    });
    const starts = (pages: ReturnType<typeof page>[]) => pdfLines({ pages }).map((line) => line.starts);

    it("splits at wider gaps, and where a short line ends a sentence", () => {
        expect(starts([page([["Dear team,", 700, 60], ["A long line", 670, 450], ["that wraps.", 655, 440], ["Next one", 625, 450], ["ends.", 610, 40], ["No gap above", 595, 450]])]))
            .toEqual([true, true, false, true, false, true]);
    });

    it("splits at first-line indents", () => {
        expect(starts([page([["Indented", 700, 430, 90], ["full line.", 685, 450], ["Indented", 670, 430, 90], ["full line.", 655, 450]])])).toEqual([true, false, true, false]);
    });

    it("keeps list items apart when the PDF has no bullet characters", () => {
        expect(starts([page([["Full line of text that", 700, 450], ["ends.", 685, 40], ["Design systems", 655, 80, 95], ["User research", 640, 70, 95]])])).toEqual([true, false, true, true]);
    });

    it("joins a sentence that runs over to the next page", () => {
        expect(starts([page([["The sentence goes", 60, 450]]), page([["on here.", 780, 450]])])).toEqual([true, false]);
    });
});
