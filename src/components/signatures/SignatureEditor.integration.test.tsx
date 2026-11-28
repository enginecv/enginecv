import { act, cleanup, configure, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/lib/db";
import { useI18nStore } from "@/lib/i18n";
import { createSignature, getSignature } from "@/lib/signatures/store";
import { makeCv, resetLetterTables } from "../../../test/setup/letter-fixtures";
import { SignatureEditor } from "./SignatureEditor";

// Database-backed UI: give async queries room when the machine is busy.
configure({ asyncUtilTimeout: 4000 });

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/signatures/x" }));

/** jsdom's Blob has no text(); FileReader reads it. */
const readBlob = (blob: Blob) => new Promise<string>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.readAsText(blob);
});

/** The HTML the preview shows: the frame's document. */
const previewHtml = () => screen.getByTestId("signature-preview-frame").getAttribute("srcdoc") ?? "";

async function openEditor() {
    await db.resumes.put(makeCv());
    const signature = await createSignature({ cvId: "cv-1" });
    render(<SignatureEditor signatureId={signature.id} />);
    await screen.findByTestId("signature-details-pane");
    await screen.findByTestId("signature-preview-frame");
    return signature;
}

describe("SignatureEditor", () => {
    beforeEach(async () => {
        await resetLetterTables();
        await db.emailSignatures.clear();
        act(() => useI18nStore.setState({ locale: "en", _hydrated: true }));
    });
    afterEach(cleanup);

    it("shows a not-found state for a signature that does not exist", async () => {
        render(<SignatureEditor signatureId="nope" />);
        expect(await screen.findByTestId("signature-missing")).toBeInTheDocument();
    });

    it("shows the CV's details in the form and the preview", async () => {
        await openEditor();
        expect(screen.getByTestId("signature-detail-name")).toHaveValue("Amina Hodzic");
        expect(previewHtml()).toContain("Amina Hodzic");
        expect(previewHtml()).toContain("mailto:amina@example.com");
    });

    it("overrides one detail for this signature, marks it, and resets it to the CV", async () => {
        const signature = await openEditor();
        fireEvent.change(screen.getByTestId("signature-detail-name"), { target: { value: "Amina H." } });
        expect(await screen.findByTestId("signature-differs-name")).toBeInTheDocument();
        await waitFor(() => expect(previewHtml()).toContain("Amina H."));
        await waitFor(async () => expect((await getSignature(signature.id))?.detailOverrides.name).toBe("Amina H."), { timeout: 4000 });
        expect((await db.resumes.get("cv-1"))?.basics.name).toBe("Amina Hodzic");

        fireEvent.click(screen.getByTestId("signature-reset-name"));
        await waitFor(() => expect(screen.getByTestId("signature-detail-name")).toHaveValue("Amina Hodzic"));
        expect(screen.queryByTestId("signature-differs-name")).toBeNull();
    });

    it("hides a detail from the signature without changing its value", async () => {
        await openEditor();
        fireEvent.click(screen.getByTestId("signature-hide-phone"));
        await waitFor(() => expect(previewHtml()).not.toContain("1234567"));
        expect(screen.getByTestId("signature-hidden-phone")).toBeInTheDocument();
        expect(screen.getByTestId("signature-detail-phone")).toHaveValue("+49 30 1234567");
    });

    it("says why an image address will not show", async () => {
        await openEditor();
        fireEvent.change(screen.getByTestId("signature-image-url"), { target: { value: "http://example.com/me.jpg" } });
        expect(await screen.findByText(/This image will not show/)).toBeInTheDocument();
    });

    it("warns about text that is hard to read on a dark background", async () => {
        await openEditor();
        fireEvent.click(screen.getByTestId("signature-preview-dark"));
        expect(await screen.findByTestId("signature-dark-contrast")).toBeInTheDocument();
    });

    it("copies the signature with formatting and plain text for pasting into a mail app", async () => {
        const write = vi.fn().mockResolvedValue(undefined);
        const original = navigator.clipboard;
        Object.defineProperty(navigator, "clipboard", { configurable: true, value: { write, writeText: vi.fn() } });
        vi.stubGlobal("ClipboardItem", class { constructor(public items: Record<string, Blob>) {} });
        try {
            await openEditor();
            fireEvent.click(screen.getByTestId("signature-export-button"));
            const dialog = await screen.findByRole("dialog");
            fireEvent.click(within(dialog).getByTestId("export-confirm-button"));
            expect(await within(dialog).findByTestId("signature-export-done")).toHaveTextContent("Paste it into your mail app");
            const item = write.mock.calls[0][0][0] as { items: Record<string, Blob> };
            expect(Object.keys(item.items)).toEqual(["text/html", "text/plain"]);
            expect(await readBlob(item.items["text/html"])).toContain("Amina Hodzic");
        } finally {
            Object.defineProperty(navigator, "clipboard", { configurable: true, value: original });
            vi.unstubAllGlobals();
        }
    });

    it("stops following the CV and keeps what it showed", async () => {
        const signature = await openEditor();
        const { chooseOption } = await import("../../../test/setup/select");
        await chooseOption(screen.getByTestId("signature-source"), "My own details, no CV");
        await waitFor(async () => expect(await getSignature(signature.id)).toMatchObject({ cvId: null, standalone: true, detailOverrides: { name: "Amina Hodzic" } }));
        await waitFor(() => expect(previewHtml()).toContain("Amina Hodzic"));
    });
    it("applies a theme from the gallery and keeps the details", async () => {
        const signature = await openEditor();
        fireEvent.click(screen.getByTestId("signature-tab-design"));
        fireEvent.click(screen.getByTestId("signature-browse-themes"));
        const gallery = await screen.findByTestId("signature-theme-gallery");
        fireEvent.click(within(gallery).getByTestId("signature-theme-midnight"));
        await waitFor(() => expect(screen.queryByTestId("signature-theme-gallery")).toBeNull());
        await waitFor(() => expect(previewHtml()).toContain('bgcolor="#111827"'));
        expect(previewHtml()).toContain("Amina Hodzic");
        await waitFor(async () => expect((await getSignature(signature.id))?.design).toMatchObject({ theme: "midnight", columns: 2 }), { timeout: 4000 });
    });

    it("hides a block, and moves one to the second column", async () => {
        await openEditor();
        fireEvent.click(screen.getByTestId("signature-tab-design"));
        fireEvent.click(screen.getByTestId("signature-block-details-toggle"));
        await waitFor(() => expect(previewHtml()).not.toContain("mailto:amina@example.com"));
        fireEvent.click(screen.getByTestId("signature-block-details-toggle"));
        fireEvent.click(screen.getByTestId("signature-columns-2"));
        fireEvent.click(await screen.findByTestId("signature-block-details-right"));
        await waitFor(() => expect(previewHtml().split("<td valign=")).toHaveLength(3));
    });
});
