import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useI18nStore } from "@/lib/i18n";
import { useExportSupportPromptStore } from "@/lib/preferences/export-support";
import { DEFAULT_CLIENT_PREFERENCES } from "@/lib/preferences/schema";
import { useClientPreferencesStore } from "@/lib/preferences/store";
import { ENGINECV_REPO_URL, getKofiUrl } from "@/lib/support";
import { ExportSupportCard } from "./ExportSupportCard";

const fetchMock = vi.fn(async () => new Response(null, { status: 204 }));

function sentBodies() {
    return fetchMock.mock.calls.map((call) => JSON.parse(((call as unknown[])[1] as RequestInit).body as string));
}

describe("ExportSupportCard", () => {
    beforeEach(() => {
        localStorage.clear();
        fetchMock.mockClear();
        vi.stubGlobal("fetch", fetchMock);
        useI18nStore.setState({ locale: "en" });
        useClientPreferencesStore.setState({ preferences: DEFAULT_CLIENT_PREFERENCES, hydrated: false });
        useExportSupportPromptStore.setState({ visible: false, mode: "support" });
    });

    afterEach(() => {
        cleanup();
        vi.unstubAllGlobals();
        localStorage.clear();
    });

    it("renders nothing until an export milestone shows it", () => {
        render(<ExportSupportCard onFeedback={vi.fn()} />);

        expect(screen.queryByTestId("export-support-card")).toBeNull();
        expect(screen.queryByTestId("export-feedback-card")).toBeNull();
    });

    it("never asks for feedback outside enginecv.app: the first export shows the support card", () => {
        render(<ExportSupportCard onFeedback={vi.fn()} />);
        act(() => useExportSupportPromptStore.getState().showAfterExport());

        expect(screen.queryByTestId("export-feedback-card")).toBeNull();
        expect(screen.getByTestId("export-support-card")).toBeInTheDocument();
        expect(useClientPreferencesStore.getState().preferences.support.feedbackAsked).toBe(false);
        expect(fetchMock).not.toHaveBeenCalled();
    });

    describe("after the first export on enginecv.app", () => {
        beforeEach(() => {
            vi.stubEnv("NEXT_PUBLIC_HOSTED", "true");
        });

        afterEach(() => {
            vi.unstubAllEnvs();
        });

        it("asks once whether EngineCV did the job, then shows the support card on later milestones", () => {
            render(<ExportSupportCard onFeedback={vi.fn()} />);
            act(() => useExportSupportPromptStore.getState().showAfterExport());

            expect(screen.getByTestId("export-feedback-card")).toHaveTextContent("Did EngineCV do what you needed?");
            expect(useClientPreferencesStore.getState().preferences.support.feedbackAsked).toBe(true);

            fireEvent.click(screen.getByTestId("export-feedback-close"));
            expect(fetchMock).not.toHaveBeenCalled();

            act(() => useExportSupportPromptStore.getState().showAfterExport());
            expect(screen.getByTestId("export-support-card")).toBeInTheDocument();
        });

        it("sends a no with a comment and an email, and says thank you", async () => {
            render(<ExportSupportCard onFeedback={vi.fn()} />);
            act(() => useExportSupportPromptStore.getState().showAfterExport());

            fireEvent.click(screen.getByTestId("export-feedback-no"));
            expect(screen.getByText("Sorry about that. What got in the way?")).toBeInTheDocument();
            fireEvent.change(screen.getByTestId("export-feedback-form-comment"), { target: { value: "My photo was cut off" } });
            fireEvent.change(screen.getByTestId("export-feedback-form-email"), { target: { value: "ana@example.com" } });
            fireEvent.click(screen.getByTestId("export-feedback-form-send"));

            await screen.findByText("Thank you. Every message is read.");
            expect(fetchMock).toHaveBeenCalledWith("/api/feedback", expect.objectContaining({ method: "POST", credentials: "omit" }));
            expect(sentBodies()).toEqual([expect.objectContaining({ rating: "no", comment: "My photo was cut off", email: "ana@example.com", trigger: "export", locale: "en" })]);
        });

        it("still counts a yes when the person skips the comment", async () => {
            render(<ExportSupportCard onFeedback={vi.fn()} />);
            act(() => useExportSupportPromptStore.getState().showAfterExport());

            fireEvent.click(screen.getByTestId("export-feedback-yes"));
            fireEvent.click(screen.getByTestId("export-feedback-form-secondary"));

            await waitFor(() => expect(sentBodies()).toEqual([expect.objectContaining({ rating: "yes", comment: "", email: null })]));
            expect(screen.queryByTestId("export-feedback-card")).toBeNull();
        });

        it("refuses an email that is not an address and keeps what was typed when sending fails", async () => {
            fetchMock.mockResolvedValueOnce(new Response(null, { status: 503 }));
            render(<ExportSupportCard onFeedback={vi.fn()} />);
            act(() => useExportSupportPromptStore.getState().showAfterExport());
            fireEvent.click(screen.getByTestId("export-feedback-no"));
            fireEvent.change(screen.getByTestId("export-feedback-form-comment"), { target: { value: "Fonts" } });

            fireEvent.change(screen.getByTestId("export-feedback-form-email"), { target: { value: "not-an-email" } });
            fireEvent.click(screen.getByTestId("export-feedback-form-send"));
            expect(screen.getByRole("alert")).toHaveTextContent("That email address doesn't look right.");
            expect(fetchMock).not.toHaveBeenCalled();

            fireEvent.change(screen.getByTestId("export-feedback-form-email"), { target: { value: "" } });
            fireEvent.click(screen.getByTestId("export-feedback-form-send"));
            expect(await screen.findByTestId("export-feedback-form-error")).toHaveTextContent("could not be sent");
            expect(screen.getByTestId("export-feedback-form-comment")).toHaveValue("Fonts");
        });
    });

    it("shows the Ko-fi export placement without taking focus", () => {
        render(<ExportSupportCard onFeedback={vi.fn()} />);
        const before = document.activeElement;

        act(() => useExportSupportPromptStore.getState().show());

        expect(screen.getByRole("link", { name: "Buy me a coffee on Ko-fi" })).toHaveAttribute(
            "href",
            getKofiUrl("export"),
        );
        expect(document.activeElement).toBe(before);
    });

    it("links to the GitHub repo for a star and opens the in-app feedback for feedback", () => {
        const onFeedback = vi.fn();
        render(<ExportSupportCard onFeedback={onFeedback} />);
        act(() => useExportSupportPromptStore.getState().show());

        expect(screen.getByRole("link", { name: "Star on GitHub" })).toHaveAttribute("href", ENGINECV_REPO_URL);
        fireEvent.click(screen.getByRole("button", { name: "Share feedback" }));
        expect(onFeedback).toHaveBeenCalledOnce();
        expect(screen.queryByTestId("export-support-card")).toBeNull();
    });

    it("persists 'Don't show again'", () => {
        render(<ExportSupportCard onFeedback={vi.fn()} />);
        act(() => useExportSupportPromptStore.getState().show());

        fireEvent.click(screen.getByTestId("export-support-dismiss"));

        expect(screen.queryByTestId("export-support-card")).toBeNull();
        expect(useClientPreferencesStore.getState().preferences.support.exportPromptDismissed).toBe(true);
    });

    it("closes without dismissing for good", () => {
        render(<ExportSupportCard onFeedback={vi.fn()} />);
        act(() => useExportSupportPromptStore.getState().show());

        fireEvent.click(screen.getByRole("button", { name: "Close" }));

        expect(screen.queryByTestId("export-support-card")).toBeNull();
        expect(useClientPreferencesStore.getState().preferences.support.exportPromptDismissed).toBe(false);
    });
});
