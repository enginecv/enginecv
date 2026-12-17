import { create } from "zustand";
import { useClientPreferencesStore } from "./store";
import { isAppOnly, isHostedDeployment } from "@/lib/hosted";

export const EXPORT_SUPPORT_PROMPT_MILESTONES = [1, 5, 15] as const;

export function isExportSupportMilestone(count: number): boolean {
    return EXPORT_SUPPORT_PROMPT_MILESTONES.some((milestone) => milestone === count);
}

export function recordSuccessfulExport(): boolean {
    const store = useClientPreferencesStore.getState();
    if (!store.hydrated) store.hydrate();

    const { preferences, updateSection } = useClientPreferencesStore.getState();
    const next = preferences.support.successfulExportCount + 1;
    updateSection("support", { successfulExportCount: next });

    // A self-hosted copy has one support link on the dashboard and never asks.
    return !isAppOnly() && !preferences.support.exportPromptDismissed && isExportSupportMilestone(next);
}

export function dismissExportSupportPrompt(): void {
    const store = useClientPreferencesStore.getState();
    if (!store.hydrated) store.hydrate();

    useClientPreferencesStore.getState().updateSection("support", {
        exportPromptDismissed: true,
    });
}

/** The card either asks whether EngineCV did the job (once) or offers ways to support it. */
export type ExportPromptMode = "feedback" | "support";

/** "feedback" the first time it is asked for, then "support"; asking is remembered at once. Only enginecv.app asks. */
function takeExportPromptMode(): ExportPromptMode {
    if (!isHostedDeployment()) return "support";
    const store = useClientPreferencesStore.getState();
    if (!store.hydrated) store.hydrate();
    const { preferences, updateSection } = useClientPreferencesStore.getState();
    if (preferences.support.feedbackAsked) return "support";
    updateSection("support", { feedbackAsked: true });
    return "feedback";
}

interface ExportSupportPromptState {
    visible: boolean;
    mode: ExportPromptMode;
    /** Shows the support card, e.g. from the command palette. */
    show: () => void;
    /** After an export milestone: the feedback question the first time, the support card after that. */
    showAfterExport: () => void;
    hide: () => void;
}

/** Session-only visibility of the post-export card; the persisted state lives in `support` preferences. */
export const useExportSupportPromptStore = create<ExportSupportPromptState>((set) => ({
    visible: false,
    mode: "support",
    show: () => set({ visible: true, mode: "support" }),
    showAfterExport: () => set({ visible: true, mode: takeExportPromptMode() }),
    hide: () => set({ visible: false }),
}));
