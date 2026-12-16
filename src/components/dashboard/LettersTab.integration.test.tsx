import { act, cleanup, fireEvent, render, screen, waitFor, within, configure } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import { useI18nStore } from "@/lib/i18n";
import { toLetterFile } from "@/lib/letters/file-format";
import { makeCv, makeLetter, resetLetterTables } from "../../../test/setup/letter-fixtures";
import { LettersTab } from "./LettersTab";

// Database-backed UI: give async queries room when the machine is busy.
configure({ asyncUtilTimeout: 4000 });

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/dashboard" }));

describe("LettersTab", () => {
    beforeEach(async () => {
        push.mockClear();
        await resetLetterTables();
        act(() => useI18nStore.setState({ locale: "en", _hydrated: true }));
    });
    afterEach(cleanup);

    it("with no CV, offers to create one and still lets the person write a standalone letter", async () => {
        const onCreateCv = vi.fn();
        render(<LettersTab onCvFile={vi.fn()} onCreateCv={onCreateCv} />);
        expect(await screen.findByTestId("letters-empty")).toBeInTheDocument();
        fireEvent.click(screen.getByTestId("letters-create-cv"));
        expect(onCreateCv).toHaveBeenCalledTimes(1);

        fireEvent.click(screen.getByTestId("letter-new"));
        await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
        const [letter] = await db.coverLetters.toArray();
        expect(letter).toMatchObject({ cvId: null, standalone: true, status: "draft" });
        expect(push).toHaveBeenCalledWith(`/letters/${letter.id}`);
    });

    it("offers to start without a CV in the picker", async () => {
        await db.resumes.put(makeCv({ id: "cv-a", title: "Design CV" }));
        render(<LettersTab onCvFile={vi.fn()} onCreateCv={vi.fn()} />);
        fireEvent.click(await screen.findByTestId("letter-new"));
        const dialog = await screen.findByTestId("letters-cv-picker");
        fireEvent.click(within(dialog).getByText("Start without a CV"));
        fireEvent.click(within(dialog).getByTestId("letters-cv-create"));
        await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
        expect((await db.coverLetters.toArray())[0]).toMatchObject({ cvId: null, standalone: true });
    });

    it("groups standalone letters apart from letters whose CV was deleted", async () => {
        await db.coverLetters.bulkPut([
            makeLetter({ id: "s1", cvId: null, standalone: true, company: "Solo Co" }),
            makeLetter({ id: "o1", cvId: "gone", company: "Orphan Co" }),
        ]);
        render(<LettersTab onCvFile={vi.fn()} onCreateCv={vi.fn()} />);
        const standalone = await screen.findByTestId("letters-group-standalone");
        expect(within(standalone).getAllByText(/Solo Co/).length).toBeGreaterThan(0);
        expect(within(standalone).queryByTestId("letter-needs-cv")).toBeNull();
        expect(within(screen.getByTestId("letters-group-none")).getAllByText(/Orphan Co/).length).toBeGreaterThan(0);
    });

    it("imports a letter for the chosen CV, showing what was read and what is left out", async () => {
        await db.resumes.bulkPut([makeCv({ id: "cv-a", title: "Design CV" }), makeCv({ id: "cv-b", title: "German CV", language: "de-AT" })]);
        render(<LettersTab onCvFile={vi.fn()} onCreateCv={vi.fn()} />);
        const file = new File(["Acme GmbH\n\nBewerbung als Designerin\n\nSehr geehrte Frau Kaya,\n\nMein Text.\n\nMit freundlichen Grüßen\n\nAmina"], "Acme.txt");
        fireEvent.change(await screen.findByTestId("letters-import-input"), { target: { files: [file] } });

        const dialog = await screen.findByTestId("letters-cv-picker");
        expect(within(dialog).getByTestId("letter-import-summary")).toHaveTextContent("Bewerbung als Designerin");
        expect(within(dialog).getByTestId("letter-import-left-out")).toHaveTextContent("Acme GmbH");
        expect(await db.coverLetters.count()).toBe(0); // nothing is saved before the person confirms
        fireEvent.click(within(dialog).getByText("German CV"));
        fireEvent.click(within(dialog).getByTestId("letters-cv-create"));

        await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
        const [letter] = await db.coverLetters.toArray();
        expect(letter).toMatchObject({ cvId: "cv-b", status: "draft", title: "Acme", language: "de-AT", layout: "din5008", salutation: "Sehr geehrte Frau Kaya,", closing: "Mit freundlichen Grüßen" });
        expect(letter.paragraphs.map((paragraph) => paragraph.markdown)).toEqual(["Mein Text."]);
    });

    it("imports a sent letter's JSON, dropped on the page, as a new draft of its own", async () => {
        const original = makeLetter({ id: "old", cvId: "elsewhere", senderOverrides: { phone: "123" } });
        render(<LettersTab onCvFile={vi.fn()} onCreateCv={vi.fn()} />);
        await screen.findByTestId("letters-empty");
        const file = new File([JSON.stringify({ ...toLetterFile(original, { hideContact: false }), status: "sent" })], "letter.json");
        const transfer = { dataTransfer: { types: ["Files"], files: [file] } };
        fireEvent.dragEnter(window, transfer);
        expect(screen.getByTestId("dashboard-drop-overlay")).toBeInTheDocument();
        fireEvent.drop(window, transfer);
        fireEvent.click(await screen.findByTestId("letters-cv-create"));

        await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
        const [letter] = await db.coverLetters.toArray();
        expect(letter).toMatchObject({ cvId: null, standalone: true, status: "draft", company: "Acme", senderOverrides: { phone: "123" } });
        expect(letter.id).not.toBe("old");
    });

    it("hands a CV to the CV import", async () => {
        const onCvFile = vi.fn();
        render(<LettersTab onCvFile={onCvFile} onCreateCv={vi.fn()} />);
        const cv = new File([JSON.stringify(makeCv())], "cv.json");
        fireEvent.change(await screen.findByTestId("letters-import-input"), { target: { files: [cv] } });
        await waitFor(() => expect(onCvFile).toHaveBeenCalledWith(cv));
        expect(screen.queryByTestId("letters-error")).toBeNull();
    });

    it("says why a file cannot be imported and saves nothing", async () => {
        render(<LettersTab onCvFile={vi.fn()} onCreateCv={vi.fn()} />);
        fireEvent.change(await screen.findByTestId("letters-import-input"), { target: { files: [new File(["x"], "letter.odt")] } });
        expect(await screen.findByTestId("letters-error")).toHaveTextContent(/letter\.odt: This file type can't be imported/);
        expect(await db.coverLetters.count()).toBe(0);
    });

    it("shows an empty state when there are CVs but no letters", async () => {
        await db.resumes.put(makeCv());
        render(<LettersTab onCvFile={vi.fn()} onCreateCv={vi.fn()} />);
        expect(await screen.findByTestId("letters-empty")).toBeInTheDocument();
        expect(screen.getByTestId("letter-new")).toBeInTheDocument();
    });

    it("creates a letter for the only CV and opens it", async () => {
        const cv = makeCv();
        await db.resumes.put(cv);
        render(<LettersTab onCvFile={vi.fn()} onCreateCv={vi.fn()} />);
        fireEvent.click(await screen.findByTestId("letter-new"));
        fireEvent.click(within(await screen.findByTestId("letters-cv-picker")).getByTestId("letters-cv-create")); // the first CV is preselected

        await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
        const [letter] = await db.coverLetters.toArray();
        expect(letter).toMatchObject({ cvId: cv.id, status: "draft" });
        expect(push).toHaveBeenCalledWith(`/letters/${letter.id}`);
    });

    it("asks which CV when there are several, and links the letter to the one chosen", async () => {
        await db.resumes.bulkPut([makeCv({ id: "cv-a", title: "Design CV" }), makeCv({ id: "cv-b", title: "Research CV" })]);
        render(<LettersTab onCvFile={vi.fn()} onCreateCv={vi.fn()} />);
        fireEvent.click(await screen.findByTestId("letter-new"));

        const dialog = await screen.findByTestId("letters-cv-picker");
        fireEvent.click(within(dialog).getByTestId("letters-cv-option-cv-b"));
        fireEvent.click(within(dialog).getByTestId("letters-cv-create"));

        await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
        expect((await db.coverLetters.toArray())[0].cvId).toBe("cv-b");
    });

    it("lists existing letters with their status and opens one on click", async () => {
        await db.resumes.put(makeCv());
        await db.coverLetters.bulkPut([
            makeLetter({ id: "l1", company: "Acme", role: "Designer", updatedAt: 5 }),
            makeLetter({ id: "l2", title: "Globex note", status: "snapshot", cvId: null, frozen: { at: 1, sender: { name: "A", headline: "", email: "", phone: "", address: "", website: "", signatureName: "A" }, design: {} as never, tokens: {}, photo: "", cvTitle: "" } as never, updatedAt: 9 }),
        ]);
        render(<LettersTab onCvFile={vi.fn()} onCreateCv={vi.fn()} />);

        const cards = await screen.findAllByTestId("letter-card");
        expect(cards).toHaveLength(2);
        // Letters are grouped by CV; the one with no CV comes last.
        expect(cards[0]).toHaveTextContent("Acme - Designer");
        expect(cards[1]).toHaveTextContent("Globex note");
        expect(within(cards[1]).getByTestId("letter-status")).toHaveTextContent("Frozen");

        fireEvent.click(within(cards[0]).getByRole("button", { name: /^Open / }));
        expect(push).toHaveBeenCalledWith("/letters/l1");
    });

    it("keeps the picker open and says so when the letter cannot be created, instead of quietly showing no letters", async () => {
        await db.resumes.bulkPut([makeCv({ id: "cv-a", title: "Design CV" }), makeCv({ id: "cv-b", title: "Research CV" })]);
        const spy = vi.spyOn(db.coverLetters, "put").mockRejectedValueOnce(new Error("storage is full"));
        const errors = vi.spyOn(console, "error").mockImplementation(() => undefined);
        render(<LettersTab onCvFile={vi.fn()} onCreateCv={vi.fn()} />);
        fireEvent.click(await screen.findByTestId("letter-new"));
        fireEvent.click(within(await screen.findByTestId("letters-cv-picker")).getByTestId("letters-cv-create"));

        expect(await screen.findByTestId("letters-cv-picker-error")).toBeInTheDocument();
        expect(screen.getByTestId("letters-cv-picker")).toBeInTheDocument(); // still there, to try again
        expect(push).not.toHaveBeenCalled();
        expect(await db.coverLetters.count()).toBe(0);

        // Trying again works once the problem is gone.
        spy.mockRestore();
        fireEvent.click(screen.getByTestId("letters-cv-create"));
        await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
        errors.mockRestore();
    });

    it("creates a letter for a CV that fails the strict schema but opens in the editor", async () => {
        const cv = JSON.parse(JSON.stringify(makeCv({ id: "odd", name: "Master Person" })));
        cv.basics.email = "not-an-email";
        await db.resumes.put(cv);
        render(<LettersTab onCvFile={vi.fn()} onCreateCv={vi.fn()} />);
        fireEvent.click(await screen.findByTestId("letter-new"));
        fireEvent.click(within(await screen.findByTestId("letters-cv-picker")).getByTestId("letters-cv-create"));
        await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
        expect((await db.coverLetters.toArray())[0]).toMatchObject({ cvId: "odd", status: "draft" });
    });

    it("shows a loading state before the data arrives", () => {
        render(<LettersTab onCvFile={vi.fn()} onCreateCv={vi.fn()} />);
        expect(screen.getByTestId("letters-loading")).toBeInTheDocument();
    });
});
