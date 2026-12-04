"use client";

import { useState } from "react";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Dialog } from "@/components/ui/dialog";
import { useTranslation } from "@/lib/i18n";
import type { PendingReview } from "@/lib/workspace/types";
import { Button } from "@/components/ui/button";

/**
 * A complete file that would remove a lot. Nothing has changed yet: apply it (a restore point is saved
 * first) or keep EngineCV's version (confirmed, because it overwrites the file).
 */
export function ReviewDialog({ docTitle, review, onApply, onKeepMine, onClose }: { docTitle: string; review: PendingReview; onApply: () => void; onKeepMine: () => void; onClose: () => void }) {
    const { t } = useTranslation();
    const [confirmKeep, setConfirmKeep] = useState(false);
    const more = review.previousCount - review.keptCount - review.removed.length;
    return (
        <>
            <Dialog onClose={onClose} layer={210} aria-label={t("workspace.review.title")} data-testid="workspace-review" className="max-w-md p-6">
                <h3 className="text-lg font-semibold text-strong">{t("workspace.review.title")}</h3>
                <p className="mt-1 text-xs text-faint">{docTitle}</p>
                <p className="mt-3 text-sm text-mid">{t("workspace.review.body", { kept: review.keptCount, previous: review.previousCount })}</p>
                <ul className="mt-2 max-h-48 list-disc space-y-0.5 overflow-auto pl-5 text-sm text-strong" data-testid="workspace-review-removed">
                    {review.removed.map((title, index) => <li key={index}>{title}</li>)}
                    {more > 0 && <li className="list-none text-faint">{t("workspace.review.andMore")} (+{more})</li>}
                </ul>
                <p className="mt-3 text-xs text-faint">{t("workspace.review.applyNote")}</p>
                <div className="mt-5 flex flex-wrap justify-end gap-2">
                    <Button type="button" onClick={() => setConfirmKeep(true)} data-testid="workspace-review-keep" variant="secondary">{t("workspace.review.keepMine")}</Button>
                    <Button type="button" onClick={onApply} data-testid="workspace-review-apply">{t("workspace.review.apply")}</Button>
                </div>
            </Dialog>
            <ConfirmModal open={confirmKeep} title={t("workspace.review.keepConfirmTitle")} description={t("workspace.review.keepConfirmBody")} confirmLabel={t("workspace.review.keepMine")} destructive onConfirm={() => { setConfirmKeep(false); onKeepMine(); }} onCancel={() => setConfirmKeep(false)} />
        </>
    );
}
