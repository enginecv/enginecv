"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";
import { letterDisplayTitle } from "@/components/dashboard/LetterCard";
import { OptionSelect } from "@/components/ui/select";
import { useTranslation } from "@/lib/i18n";
import type { DeletionDecision } from "@/lib/letters/deletion";
import type { LetterDocument } from "@/lib/letters/schema";
import type { CvChoice } from "./RepointDialog";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const SNAPSHOT = "snapshot";
const linkValue = (cvId: string) => `link:${cvId}`;

function toDecision(letterId: string, value: string): DeletionDecision | null {
    if (value === SNAPSHOT) return { letterId, action: "snapshot" };
    if (value.startsWith("link:")) return { letterId, action: "link", cvId: value.slice("link:".length) };
    return null;
}

/**
 * Shown when a CV that has letters is deleted. Nothing is deleted with it: frozen letters
 * keep their content, and each draft is either moved to another CV or frozen as it last
 * looked. The delete button stays off until every draft has an answer.
 */
export function DeleteCvDialog({ cvName, letters, otherCvs, busy, error, onConfirm, onCancel }: {
    cvName: string;
    letters: LetterDocument[];
    otherCvs: CvChoice[];
    busy: boolean;
    error: boolean;
    onConfirm: (decisions: DeletionDecision[]) => void;
    onCancel: () => void;
}) {
    const { t } = useTranslation();
    const drafts = letters.filter((letter) => letter.status === "draft");
    const frozenCount = letters.length - drafts.length;
    const [choices, setChoices] = useState<Record<string, string>>({});

    const decisions = drafts.map((draft) => toDecision(draft.id, choices[draft.id] ?? ""));
    const ready = decisions.every((decision) => decision !== null);

    const options = [
        ...otherCvs.map((cv) => ({ value: linkValue(cv.id), label: t("letters.deleteCv.follow", { cv: cv.label }) })),
        { value: SNAPSHOT, label: t("letters.deleteCv.snapshot") },
    ];

    return (
        <Dialog onClose={onCancel} aria-label={t("dashboard.deleteTitle")} data-testid="delete-cv-dialog" className="max-h-[90vh] max-w-lg overflow-y-auto p-6">
            <h2 className="text-lg font-semibold text-strong">{t("dashboard.deleteTitle")}</h2>
            <p className="mt-2 text-sm text-mid" data-testid="delete-cv-summary">{t("letters.deleteCv.summary", { name: cvName, count: letters.length })}</p>

            {frozenCount > 0 && (
                <p className="mt-3 rounded-xl border border-edge bg-surface-1 p-3 text-xs text-mid" data-testid="delete-cv-frozen">{t("letters.deleteCv.frozen", { count: frozenCount })}</p>
            )}

            {drafts.length > 0 && (
                <div className="mt-4 space-y-3">
                    <p className="text-sm font-medium text-strong">{t("letters.deleteCv.draftsIntro", { count: drafts.length })}</p>
                    {drafts.length > 1 && (
                        <label className="block space-y-1 text-xs text-faint">
                            <span className="font-medium">{t("letters.deleteCv.sameForAll")}</span>
                            <OptionSelect value="" placeholder={t("letters.deleteCv.choose")} options={options} onChange={(value) => setChoices(Object.fromEntries(drafts.map((draft) => [draft.id, value])))} data-testid="delete-choice-all" />
                        </label>
                    )}
                    <ul className="space-y-3">
                        {drafts.map((draft) => (
                            <li key={draft.id} className="space-y-1" data-testid="delete-cv-draft">
                                <p className="truncate text-sm text-strong">{letterDisplayTitle(draft, t("letters.editor.untitled"))}</p>
                                <OptionSelect value={choices[draft.id] ?? ""} placeholder={t("letters.deleteCv.choose")} options={options} onChange={(value) => setChoices((current) => ({ ...current, [draft.id]: value }))} aria-label={letterDisplayTitle(draft, t("letters.editor.untitled"))} data-testid={`delete-choice-${draft.id}`} />
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {error && <p role="alert" className="mt-3 text-sm text-danger" data-testid="delete-cv-error">{t("letters.deleteCv.error")}</p>}

            <div className="mt-5 flex justify-end gap-2">
                <Button type="button" onClick={onCancel} data-testid="delete-cv-cancel" variant="secondary">{t("dashboard.cancel")}</Button>
                <Button type="button" disabled={!ready || busy} onClick={() => onConfirm(decisions.filter((decision): decision is DeletionDecision => decision !== null))} data-testid="delete-cv-confirm" variant="danger">
                    {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                    {t("dashboard.deletePermanently")}
                </Button>
            </div>
        </Dialog>
    );
}
