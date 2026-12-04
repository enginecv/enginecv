"use client";

import { useState } from "react";
import { useTranslation } from "@/lib/i18n";
import type { RetireChoice } from "@/lib/workspace/lifecycle";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

/** Deleting a document that has a file in the workspace folder: the file is kept unless the person says otherwise. */
export function DeleteDocumentDialog({ name, description, confirmLabel, busy, onConfirm, onCancel }: { name: string; description: string; confirmLabel: string; busy?: boolean; onConfirm: (choice: RetireChoice) => void; onCancel: () => void }) {
    const { t } = useTranslation();
    const [choice, setChoice] = useState<RetireChoice>("keep-file");
    const option = "flex cursor-pointer items-start gap-2 rounded-xl border border-edge bg-surface-1 p-3 text-sm";
    return (
        <Dialog onClose={onCancel} aria-label={t("workspace.delete.title")} data-testid="workspace-delete" className="max-w-md p-6">
            <h3 className="text-lg font-semibold text-strong">{t("workspace.delete.title")}</h3>
            <p className="mt-2 text-sm text-mid">{description}</p>
            <p className="mt-3 text-xs font-semibold text-faint">{name}</p>
            <fieldset className="mt-2 space-y-2">
                <legend className="sr-only">{t("workspace.delete.fileQuestion")}</legend>
                <label className={option}>
                    <input type="radio" name="workspace-delete-choice" checked={choice === "keep-file"} onChange={() => setChoice("keep-file")} data-testid="workspace-delete-keep" className="mt-0.5" />
                    <span><span className="font-medium text-strong">{t("workspace.delete.keepFile")}</span><span className="block text-xs text-faint">{t("workspace.delete.keepFileHint")}</span></span>
                </label>
                <label className={option}>
                    <input type="radio" name="workspace-delete-choice" checked={choice === "delete-file"} onChange={() => setChoice("delete-file")} data-testid="workspace-delete-remove" className="mt-0.5" />
                    <span><span className="font-medium text-strong">{t("workspace.delete.deleteFile")}</span><span className="block text-xs text-faint">{t("workspace.delete.deleteFileHint")}</span></span>
                </label>
            </fieldset>
            <div className="mt-5 flex justify-end gap-2">
                <Button type="button" onClick={onCancel} disabled={busy} data-testid="workspace-delete-cancel" variant="secondary">{t("dashboard.cancel")}</Button>
                <Button type="button" onClick={() => onConfirm(choice)} disabled={busy} data-testid="workspace-delete-confirm" variant="danger">{confirmLabel}</Button>
            </div>
        </Dialog>
    );
}
