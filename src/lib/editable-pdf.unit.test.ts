import { zlibSync } from "fflate";
import { describe, expect, it } from "vitest";
import { editablePdfLink, readEditablePdf, readEditablePdfLink, visibleResume } from "./editable-pdf";
import { __testing, importResumeFromJsonText } from "./export";
import { toDocumentModel } from "./document-model";
import { readSourceFile } from "./import/read-source";
import { QA_HIDDEN_MARKER, QA_RESUME_FIXTURES, createQaFullResume } from "./qa/sample-resumes";
import { resumeSchema, type Resume } from "./schema";

/** A one-page PDF whose only link has this address, like the one "Save as PDF" writes. */
function pdfWithLink(address: string | null): File {
    const objects = [
        "<</Type/Catalog/Pages 2 0 R>>",
        "<</Type/Pages/Kids[3 0 R]/Count 1>>",
        `<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]${address ? "/Annots[4 0 R]" : ""}>>`,
        ...(address ? [`<</Type/Annot/Subtype/Link/Rect[0 0 2 2]/A<</S/URI/URI(${address})>>>>`] : []),
    ];
    let body = "%PDF-1.4\n";
    const offsets = objects.map((object, index) => {
        const offset = body.length;
        body += `${index + 1} 0 obj\n${object}\nendobj\n`;
        return offset;
    });
    const xref = body.length;
    body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("")}`;
    body += `trailer<</Size ${objects.length + 1}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`;
    return new File([body], "cv.pdf", { type: "application/pdf" });
}

function withPrivateData(): Resume {
    const resume = createQaFullResume();
    const SECRET = "SECRETVALUE";
    return resumeSchema.parse({
        ...resume,
        meta: { title: "My CV", description: SECRET, tags: [SECRET] },
        basics: {
            ...resume.basics,
            passport: "SECRETVALUE: 123456",
            maritalStatus: "preferNotToSay",
            locationParts: { address: SECRET, postalCode: SECRET, city: "", region: "", countryCode: "" },
            photoEdit: { original: SECRET },
        },
        aiHistory: { messages: [{ role: "user", content: SECRET }], checkpoints: [{ resumeJson: SECRET }] },
        jobContext: { company: SECRET, jdText: SECRET },
        coverLetters: [{ body: SECRET }],
        variants: [{ name: SECRET }],
        customSections: [
            ...resume.customSections,
            { id: "off", title: SECRET, layout: "text", text: SECRET },
        ],
        settings: {
            ...resume.settings,
            passportDisplay: "hide",
            contentSections: [...resume.settings.contentSections, "custom:off"],
            hiddenSections: [...resume.settings.hiddenSections, "custom:off"],
            sectionDisplay: { "custom:off": { title: SECRET } },
            footer: { ...resume.settings.footer, show: false, left: SECRET },
        },
    });
}

describe("visibleResume", () => {
    it("leaves out everything the page does not show", () => {
        const json = JSON.stringify(visibleResume(withPrivateData()));
        expect(json).not.toContain("SECRETVALUE");
        expect(json).not.toContain(QA_HIDDEN_MARKER);
        expect(json).not.toContain("preferNotToSay");
        expect(json).toContain("123456");
    });

    it("leaves out the skills and levels the design switches off", () => {
        const resume = createQaFullResume();
        resume.experience[0].skills = ["Rust"];
        resume.settings.entryLayout.showEntrySkills = false;
        resume.settings.skillsSection.showLevels = false;
        const visible = visibleResume(resume);
        expect(visible.experience.every((entry) => entry.skills.length === 0)).toBe(true);
        expect(visible.skillGroups.flatMap((group) => group.skills).every((skill) => skill.level === "")).toBe(true);

        resume.settings.entryLayout.showEntrySkills = true;
        expect(visibleResume(resume).experience.some((entry) => entry.skills.includes("Rust"))).toBe(true);
    });

    it.each(QA_RESUME_FIXTURES)("$id: the CV reads the same after a round trip", async ({ create }) => {
        const resume = create();
        // The text exports list entry skills even where the page hides them, so show them for the comparison.
        resume.settings.entryLayout.showEntrySkills = true;
        const imported = await importResumeFromJsonText(readEditablePdfLink(editablePdfLink(resume)));
        if (imported?.kind !== "resume") throw new Error("not a resume");
        expect(toDocumentModel(imported.resume)).toEqual(toDocumentModel(resume));
        expect(imported.resume.settings.typography).toEqual(resume.settings.typography);
        expect(imported.resume.settings.colors).toEqual(resume.settings.colors);
    });
});

describe("reading an editable PDF", () => {
    it("stages the CV as an EngineCV file", async () => {
        const resume = createQaFullResume();
        const [batch] = await readSourceFile(pdfWithLink(editablePdfLink(resume)));
        expect(batch.sourceId).toBe("enginecv");
        expect(batch.resume.basics.name).toBe(resume.basics.name);
    });

    it("finds nothing in any other PDF", async () => {
        expect(await readEditablePdf(pdfWithLink(null))).toBeNull();
        expect(await readEditablePdf(pdfWithLink("https://example.com"))).toBeNull();
        await expect(readSourceFile(pdfWithLink(null))).rejects.toMatchObject({ code: "pdf-without-data" });
    });

    it("reports damaged data as a read error", async () => {
        const link = editablePdfLink(createQaFullResume());
        await expect(readSourceFile(pdfWithLink(link.slice(0, link.length / 2)))).rejects.toMatchObject({ code: "unreadable" });
    });

    it("refuses data that unpacks far beyond any CV", () => {
        const packed = Buffer.from(zlibSync(new Uint8Array(61 * 1024 * 1024))).toString("base64url");
        expect(() => readEditablePdfLink(`enginecv:cv1,${packed}`)).toThrow(/too large/);
    });
});

it("adds the link without text a reader or screen reader would meet", () => {
    const page = document.createElement("div");
    __testing.addInvisibleLink(page, "enginecv:cv1,abc");
    const link = page.querySelector("a")!;
    expect(link.getAttribute("href")).toBe("enginecv:cv1,abc");
    expect(link).toHaveAttribute("aria-hidden", "true");
    expect(page.textContent).toBe("");
});
