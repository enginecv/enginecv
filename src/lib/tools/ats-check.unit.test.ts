import { describe, expect, it } from "vitest";
import { checkAtsReadability, type AtsCheck, type AtsCheckId, type PdfPageLayout, type PdfTextItem } from "./ats-check";

const WIDTH = 595;
const SIZE = 10;

type LineSpec = string | { text: string; x?: number; items?: PdfTextItem[] };

/** A page with one item per line, top to bottom, left aligned at x = 50 unless given. */
function page(lines: LineSpec[]): PdfPageLayout {
    return {
        width: WIDTH,
        height: 842,
        items: lines.flatMap((spec, index) => {
            const y = 800 - index * 14;
            if (typeof spec !== "string" && spec.items) return spec.items.map((item) => ({ ...item, y }));
            const text = typeof spec === "string" ? spec : spec.text;
            const x = typeof spec === "string" ? 50 : spec.x ?? 50;
            return [{ text, x, y, width: text.length * SIZE * 0.5, height: SIZE }];
        }),
    };
}

const FILLER = Array.from({ length: 12 }, (_, i) => `Built and ran service number ${i} for a team of ten engineers, cutting costs`);

const GOOD_CV: LineSpec[] = [
    "Amina Kovačević",
    "amina@example.com · +49 151 23456789 · Berlin",
    "Experience",
    "Backend Developer, Acme GmbH, 03/2021 – 06/2024",
    ...FILLER.slice(0, 6),
    "Education",
    "BSc Computer Science, University of Sarajevo, 09/2016 – 07/2020",
    "Skills",
    ...FILLER.slice(6),
];

const JOB = GOOD_CV[3];
const DEGREE = GOOD_CV[11];

function check(pages: PdfPageLayout[], id: AtsCheckId): AtsCheck | undefined {
    return checkAtsReadability(pages).checks.find((entry) => entry.id === id);
}

describe("checkAtsReadability", () => {
    it("passes a plain one-column CV on every check", () => {
        const report = checkAtsReadability([page(GOOD_CV)]);
        expect(report.checks.filter((entry) => entry.status !== "pass")).toEqual([]);
        expect(report.text).toContain("amina@example.com");
        expect(report.pageCount).toBe(1);
    });

    it("stops at the text check when the PDF has almost no text, as a scan does", () => {
        const report = checkAtsReadability([page(["Amina Kovačević", "Curriculum Vitae"])]);
        expect(report.checks).toEqual([{ id: "text", status: "fail", values: { words: 4 } }]);
    });

    it("fails contact without an email and warns without a phone number", () => {
        const noEmail = GOOD_CV.map((line) => (line === GOOD_CV[1] ? "+49 151 23456789 · Berlin" : line));
        expect(check([page(noEmail)], "contact")?.status).toBe("fail");
        const noPhone = GOOD_CV.map((line) => (line === GOOD_CV[1] ? "amina@example.com · Berlin" : line));
        expect(check([page(noPhone)], "contact")?.status).toBe("warn");
    });

    it("does not take a date range for a phone number", () => {
        const datesOnly = GOOD_CV.map((line) => (line === GOOD_CV[1] ? "amina@example.com · 2019 - 2023 · 01.2020 - 03.2023" : line));
        expect(check([page(datesOnly)], "contact")?.status).toBe("warn");
    });

    it("recognises headings in German, Bosnian, Spanish and French, with joined headings and colons", () => {
        const localized = GOOD_CV.map((line) => ({ Experience: "BERUFSERFAHRUNG", Education: "Obrazovanje:", Skills: "Compétences & langues" } as Record<string, string>)[line as string] ?? line);
        expect(check([page(localized)], "sections")).toMatchObject({ status: "pass", missing: [] });
    });

    it("lists the sections it found no heading for", () => {
        const noSkills = GOOD_CV.map((line) => (line === "Skills" ? "Things I know" : line));
        expect(check([page(noSkills)], "sections")).toMatchObject({ status: "warn", missing: ["skills"] });
    });

    it("does not take a sentence that starts with a heading word for a heading", () => {
        const sentence = GOOD_CV.map((line) => (line === "Skills" ? "Skills in Python, Go and Rust across many years of production work" : line));
        expect(check([page(sentence)], "sections")?.missing).toEqual(["skills"]);
    });

    it("warns about a sidebar layout but not about a centred name or right-aligned dates", () => {
        const sidebar = GOOD_CV.map((line, index) => (index > 3 && index % 2 === 0 ? { text: line as string, x: 240 } : line));
        expect(check([page(sidebar)], "layout")?.status).toBe("warn");

        const centred = [{ text: "Amina Kovačević", x: WIDTH / 2 - 37.5 }, ...GOOD_CV.slice(1)];
        const rightDates = centred.map((line) => (line === JOB ? {
            text: "",
            items: [
                { text: "Backend Developer, Acme GmbH", x: 50, y: 0, width: 140, height: SIZE },
                { text: "03/2021 – 06/2024", x: 460, y: 0, width: 85, height: SIZE },
            ],
        } : line));
        expect(check([page(rightDates)], "layout")?.status).toBe("pass");
    });

    it("warns when numeric and written-out month dates are mixed, or when there are no dates", () => {
        const mixed = GOOD_CV.map((line) => (line === DEGREE ? "BSc Computer Science, Sept. 2016 – July 2020" : line));
        expect(check([page(mixed)], "dates")).toMatchObject({ status: "warn", reason: "mixed" });
        const german = GOOD_CV.map((line) => (line === JOB ? "Backend Developer, März 2021 – Juni 2024" : line === DEGREE ? "BSc, Okt. 2016 – Juli 2020" : line));
        expect(check([page(german)], "dates")).toMatchObject({ status: "pass", values: { named: 4, numeric: 0 } });
        const none = GOOD_CV.map((line) => (line === JOB ? "Backend Developer" : line === DEGREE ? "BSc Computer Science" : line));
        expect(check([page(none)], "dates")).toMatchObject({ status: "warn", reason: "none" });
    });

    it("counts icon-font glyphs and unmapped characters", () => {
        const icons = GOOD_CV.map((line) => (line === GOOD_CV[1] ? "\uF0E0 amina@example.com \uF095 +49 151 23456789 \uFFFD" : line));
        expect(check([page(icons)], "symbols")).toMatchObject({ status: "warn", values: { count: 3 } });
    });

    it("finds letter-spaced headings that a parser reads as single letters", () => {
        const spaced = GOOD_CV.map((line) => (line === "Skills" ? "S K I L L S" : line));
        expect(check([page(spaced)], "spacing")).toMatchObject({ status: "warn", values: { example: "S K I L L S" } });
    });

    it("joins runs that touch into one word and keeps a space where there is a gap", () => {
        const split = [...GOOD_CV, {
            text: "",
            items: [
                { text: "Kuber", x: 50, y: 0, width: 25, height: SIZE },
                { text: "netes", x: 75, y: 0, width: 25, height: SIZE },
                { text: "Docker", x: 110, y: 0, width: 30, height: SIZE },
            ],
        }];
        expect(checkAtsReadability([page(split)]).text).toContain("Kubernetes Docker");
    });

    it("warns about more than two pages, using the file's page count", () => {
        expect(checkAtsReadability([page(GOOD_CV)], 3).checks.find((entry) => entry.id === "length")).toMatchObject({ status: "warn", values: { pages: 3 } });
    });
});
