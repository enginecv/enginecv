import { Unzlib, zlibSync } from "fflate";
import { isHiddenDisability } from "./disability";
import { readFileBytes } from "./import/read-file";
import { isHiddenMaritalStatus } from "./marital-status";
import { getVisibleSectionEntries, visibleEntries } from "./preview/visibility";
import { getSectionKeyResolver, isCustomSectionEmpty } from "./resume-sections";
import { createEmptyResume, type Resume } from "./schema";
import { resolveSkillsSection } from "./skills/levels";

/**
 * Editable PDFs: the browser's "Save as PDF" makes the file, so nothing can be attached to it. It does
 * keep links, so the CV travels as compressed JSON in the address of one invisible link on the first
 * page. The scheme is our own: following the link does nothing, so the data never reaches a server.
 */

const LINK_PREFIX = "enginecv:cv1,";

const MAX_EDITABLE_PDF_BYTES = 30 * 1024 * 1024;
/** Stops a crafted file from unpacking into gigabytes. */
const MAX_CV_JSON_BYTES = 60 * 1024 * 1024;

const WITHOUT_COUNTRY = /(^|;)[^:;]*:/g;

/**
 * The CV as its PDF shows it. Whoever gets the PDF can read this, so it is built from the parts the page
 * renders: hidden sections and entries, private notes, AI chats, job details, the uncropped photo and
 * values the design switches off all stay out. A field added to the schema later stays out until it is
 * listed here.
 */
export function visibleResume(resume: Resume): Resume {
    const empty = createEmptyResume();
    const { shouldRender, customKeys } = getSectionKeyResolver(resume);
    const entries = getVisibleSectionEntries(resume);
    const { settings, basics, customization } = resume;

    const showsEntrySkills = (key: string) =>
        customization.sectionOverrides[key]?.entryLayout?.showEntrySkills ?? settings.entryLayout.showEntrySkills;
    const withShownSkills = <T extends { skills: string[] }>(key: string, list: T[]): T[] =>
        showsEntrySkills(key) ? list : list.map((entry) => ({ ...entry, skills: [] }));
    const section = <T,>(base: string, list: T[]): T[] => (shouldRender(base) ? list : []);
    const sectionWithSkills = <T extends { skills: string[] }>(base: string, list: T[]): T[] =>
        section(base, withShownSkills(base, list));
    const documents = (value: string, display: string) => (display === "hide" ? value.replace(WITHOUT_COUNTRY, "$1").trim() : value);

    const showLevels = resolveSkillsSection(resume).showLevels;
    const skillGroups = section("skills", entries.skillGroups).map((group) => ({
        ...group,
        skills: showLevels ? group.skills : group.skills.map((skill) => ({ ...skill, level: "" })),
    }));

    const customSections = resume.customSections
        .filter((custom) => customKeys.has(`custom:${custom.id}`) && !isCustomSectionEmpty(custom))
        .map((custom) => ({
            ...custom,
            text: custom.layout === "text" ? custom.text : "",
            tags: custom.layout === "tags" ? custom.tags : [],
            entries: custom.layout === "entries" ? withShownSkills(`custom:${custom.id}`, visibleEntries(custom.entries)) : [],
        }));

    const hidden = new Set(settings.hiddenSections);
    const shown = <T,>(record: Record<string, T>): Record<string, T> =>
        Object.fromEntries(Object.entries(record).filter(([key]) => !hidden.has(key)));

    return {
        ...empty,
        version: resume.version,
        basics: {
            ...basics,
            photoEdit: null,
            // Only `location` is shown; the parts can hold a full street address.
            locationParts: empty.basics.locationParts,
            nationality: settings.nationalityDisplay === "hide" ? "" : basics.nationality,
            passport: documents(basics.passport, settings.passportDisplay),
            nationalId: documents(basics.nationalId, settings.nationalIdDisplay),
            visa: documents(basics.visa, settings.visaDisplay),
            militaryService: documents(basics.militaryService, settings.militaryServiceDisplay),
            drivingLicense: documents(basics.drivingLicense, settings.licenseDisplay),
            maritalStatus: isHiddenMaritalStatus(basics.maritalStatus) ? "" : basics.maritalStatus,
            disability: isHiddenDisability(basics.disability) ? "" : basics.disability,
            customLinks: basics.customLinks.filter((link) => link.url),
        },
        // The title already names the PDF file. The description and tags are only for the dashboard.
        meta: { title: resume.meta.title, description: "", tags: [] },
        skillGroups,
        experience: sectionWithSkills("experience", entries.experience),
        education: sectionWithSkills("education", entries.education),
        courses: sectionWithSkills("courses", entries.courses),
        projects: sectionWithSkills("projects", entries.projects),
        organisations: sectionWithSkills("organisations", entries.organisations),
        certificates: sectionWithSkills("certificates", entries.certificates),
        awards: sectionWithSkills("awards", entries.awards),
        publications: sectionWithSkills("publications", entries.publications),
        references: section("references", entries.references),
        declaration: section("declaration", entries.declaration),
        languages: section("languages", entries.languages),
        interests: section("interests", entries.interests),
        customSections,
        customization: { ...customization, sectionOverrides: shown(customization.sectionOverrides) },
        settings: {
            ...settings,
            contentSections: settings.contentSections.filter((key) => !hidden.has(key)),
            hiddenSections: [],
            sectionDisplay: shown(settings.sectionDisplay),
            footer: settings.footer.show ? settings.footer : { ...settings.footer, left: "", middle: "", right: "" },
            ai: empty.settings.ai,
        },
    };
}

function toBase64Url(bytes: Uint8Array): string {
    let binary = "";
    for (let offset = 0; offset < bytes.length; offset += 0x8000) {
        binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
    }
    return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array {
    const binary = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

/** The link address that makes a printed PDF editable again. */
export function editablePdfLink(resume: Resume): string {
    const json = new TextEncoder().encode(JSON.stringify(visibleResume(resume)));
    return LINK_PREFIX + toBase64Url(zlibSync(json, { level: 9 }));
}

/** The CV's JSON text from such a link. Throws when the data is damaged or far too large. */
export function readEditablePdfLink(link: string): string {
    const chunks: Uint8Array[] = [];
    let size = 0;
    let ended = false;
    const unzip = new Unzlib((chunk, final) => {
        size += chunk.length;
        if (size > MAX_CV_JSON_BYTES) throw new Error("The CV data in this PDF is too large.");
        chunks.push(chunk);
        ended = final;
    });
    const packed = fromBase64Url(link.slice(LINK_PREFIX.length));
    // In small steps, so the size check runs before much is unpacked.
    const step = 0x4000;
    for (let offset = 0; offset < packed.length; offset += step) {
        unzip.push(packed.subarray(offset, offset + step), offset + step >= packed.length);
    }
    if (!ended) throw new Error("The CV data in this PDF is damaged.");

    const json = new Uint8Array(size);
    let offset = 0;
    for (const chunk of chunks) {
        json.set(chunk, offset);
        offset += chunk.length;
    }
    return new TextDecoder().decode(json);
}

/**
 * The CV's JSON text from an editable PDF, or null when the file has none (any other PDF, or one that
 * lost its links). Throws when the data is there but damaged. Read in the browser, never uploaded.
 */
export async function readEditablePdf(file: File): Promise<string | null> {
    if (file.size > MAX_EDITABLE_PDF_BYTES) return null;
    const bytes = await readFileBytes(file);

    // pdf.js is large: load it only when a PDF is imported.
    const { getDocumentProxy } = await import("unpdf");
    let link: string | undefined;
    try {
        const pdf = await getDocumentProxy(bytes);
        try {
            // Other tools may put pages in front, so every page is checked.
            for (let number = 1; number <= pdf.numPages && !link; number++) {
                const annotations = await (await pdf.getPage(number)).getAnnotations() as { url?: string; unsafeUrl?: string }[];
                link = annotations.map(({ unsafeUrl, url }) => unsafeUrl ?? url ?? "").find((address) => address.startsWith(LINK_PREFIX));
            }
        } finally {
            void pdf.loadingTask.destroy();
        }
    } catch {
        // Not readable as a PDF: the other readers say what is wrong with it.
        return null;
    }
    return link ? readEditablePdfLink(link) : null;
}
