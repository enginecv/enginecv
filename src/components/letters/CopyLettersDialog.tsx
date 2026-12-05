"use client";

import { Loader2 } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

/** After a CV is duplicated: its letters stay with the original, and the person may copy them onto the new CV too. */
export function CopyLettersDialog({ count, busy, error, onCopy, onSkip }: {
    count: number;
    busy: boolean;
    error: boolean;
    onCopy: () => void;
    onSkip: () => void;
}) {
    const { t } = useTranslation();
    return (
        <Dialog onClose={onSkip} aria-label={t("letters.copyLetters.title")} data-testid="copy-letters-dialog" className="max-w-md p-6">
            <h2 className="text-lg font-semibold text-strong">{t("letters.copyLetters.title")}</h2>
            <p className="mt-2 text-sm text-mid">{t("letters.copyLetters.body", { count })}</p>
            {error && <p role="alert" className="mt-3 text-sm text-danger">{t("letters.action.error")}</p>}
            <div className="mt-5 flex justify-end gap-2">
                <Button type="button" onClick={onSkip} data-testid="copy-letters-skip" variant="secondary">{t("letters.copyLetters.skip")}</Button>
                <Button type="button" disabled={busy} onClick={onCopy} data-testid="copy-letters-copy">
                    {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                    {t("letters.copyLetters.copy", { count })}
                </Button>
            </div>
        </Dialog>
    );
}
