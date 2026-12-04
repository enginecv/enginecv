"use client";

import { Loader2 } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import type { LetterWarning } from "@/lib/letters/resolve";
import { warningText } from "./warnings";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

/** Asks before a letter is frozen as sent, and shows what looks wrong with it first. */
export function MarkSentDialog({ warnings, busy, onConfirm, onClose }: {
    warnings: LetterWarning[];
    busy: boolean;
    onConfirm: () => void;
    onClose: () => void;
}) {
    const { t } = useTranslation();
    return (
        <Dialog onClose={onClose} aria-label={t("letters.send.title")} data-testid="letter-send-dialog" className="max-w-md p-6">
            <h2 className="text-lg font-semibold text-strong">{t("letters.send.title")}</h2>
            <p className="mt-2 text-sm text-mid">{t("letters.send.body")}</p>
            {warnings.length > 0 && (
                <div className="mt-4 rounded-xl border border-accent/30 bg-surface-1 p-3" data-testid="letter-send-warnings">
                    <p className="text-xs font-semibold text-strong">{t("letters.send.warningsIntro")}</p>
                    <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-mid">
                        {warnings.map((warning, index) => <li key={index}>{warningText(t, warning)}</li>)}
                    </ul>
                </div>
            )}
            <div className="mt-5 flex justify-end gap-2">
                <Button type="button" onClick={onClose} variant="secondary">{t("dashboard.cancel")}</Button>
                <Button type="button" disabled={busy} onClick={onConfirm} data-testid="letter-send-confirm">
                    {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                    {t(warnings.length > 0 ? "letters.send.confirmAnyway" : "letters.send.confirm")}
                </Button>
            </div>
        </Dialog>
    );
}
