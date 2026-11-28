import { act, cleanup, configure, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import { useI18nStore } from "@/lib/i18n";
import { createSignature, listSignatures } from "@/lib/signatures/store";
import { makeCv, resetLetterTables } from "../../../test/setup/letter-fixtures";
import { SignaturesTab } from "./SignaturesTab";

configure({ asyncUtilTimeout: 4000 });

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/dashboard" }));

describe("SignaturesTab", () => {
    beforeEach(async () => {
        push.mockClear();
        await resetLetterTables();
        await db.emailSignatures.clear();
        act(() => useI18nStore.setState({ locale: "en", _hydrated: true }));
    });
    afterEach(cleanup);

    it("with no CV, starts a standalone signature straight away", async () => {
        render(<SignaturesTab />);
        fireEvent.click(await screen.findByTestId("signatures-empty-create"));
        await waitFor(() => expect(push).toHaveBeenCalledTimes(1));
        const [created] = await listSignatures();
        expect(created).toMatchObject({ standalone: true, cvId: null });
        // A new signature opens on the theme gallery.
        expect(push).toHaveBeenCalledWith(`/signatures/${created.id}?themes`);
    });

    it("asks which CV to follow, and creates one linked to it", async () => {
        await db.resumes.put(makeCv({ title: "Design CV" }));
        render(<SignaturesTab />);
        fireEvent.click(await screen.findByTestId("signature-new"));
        const picker = await screen.findByTestId("signatures-cv-picker");
        fireEvent.click(within(picker).getByTestId("signatures-cv-create"));
        await waitFor(async () => expect((await listSignatures())[0]).toMatchObject({ cvId: "cv-1", standalone: false }));
    });

    it("lists signatures with what they follow, and deletes one with undo", async () => {
        await db.resumes.put(makeCv({ title: "Design CV" }));
        await createSignature({ cvId: "cv-1", title: "Work" });
        render(<SignaturesTab />);
        const card = await screen.findByTestId("signature-card");
        expect(within(card).getByText("Work")).toBeInTheDocument();
        expect(await within(card).findByText("Follows Design CV")).toBeInTheDocument();

        fireEvent.click(within(card).getByTestId("signature-action-delete"));
        fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "Delete signature" }));
        await waitFor(() => expect(screen.queryByTestId("signature-card")).toBeNull());
        fireEvent.click(await screen.findByTestId("signature-undo-button"));
        expect(await screen.findByTestId("signature-card")).toBeInTheDocument();
    });

    it("duplicates a signature under a copy name", async () => {
        await createSignature({ title: "Work" });
        render(<SignaturesTab />);
        fireEvent.click(await screen.findByTestId("signature-action-duplicate"));
        await waitFor(async () => expect((await listSignatures()).map((entry) => entry.title).sort()).toEqual(["Work", "Work (copy)"]));
    });
});
