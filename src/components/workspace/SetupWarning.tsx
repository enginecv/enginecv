"use client";

import { ShieldAlert } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

/**
 * Shown before the first file is written: the files hold personal details, and where the folder
 * syncs decides who can see them. The person can leave contact details out of the files.
 */
export function SetupWarning({ hideContact, onHideChange, onContinue, onCancel }: {
    hideContact: boolean;
    onHideChange: (hide: boolean) => void;
    onContinue: () => void;
    onCancel: () => void;
}) {
    const { t } = useTranslation();
    return (
        <Dialog onClose={onCancel} layer={220} aria-label={t("workspace.warning.title")} data-testid="workspace-warning" className="max-w-md p-6">
            <div className="flex items-start gap-3">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden="true" />
                <div className="min-w-0">
                    <h2 className="text-lg font-semibold text-strong">{t("workspace.warning.title")}</h2>
                    <p className="mt-2 text-sm text-mid">{t("workspace.warning.body")}</p>
                </div>
            </div>
            <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-edge bg-surface-1 p-3">
                <input type="checkbox" checked={hideContact} onChange={(event) => onHideChange(event.target.checked)} data-testid="workspace-warning-hide" className="mt-1" />
                <span className="min-w-0">
                    <span className="block text-sm font-medium text-strong">{t("workspace.warning.hide")}</span>
                    <span className="block text-xs text-mid">{t("workspace.warning.hideHint")}</span>
                </span>
            </label>
            <div className="mt-5 flex justify-end gap-2">
                <Button type="button" onClick={onCancel} data-testid="workspace-warning-cancel" variant="secondary">{t("dashboard.cancel")}</Button>
                <Button type="button" onClick={onContinue} data-testid="workspace-warning-continue">{t("workspace.warning.continue")}</Button>
            </div>
        </Dialog>
    );
}
