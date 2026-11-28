"use client";

import { Loader2 } from "lucide-react";
import { useMemo, useState } from "react";
import { CvChoiceGrid, type CvChoice } from "@/components/letters/CvChoiceGrid";
import { useDialogFocus } from "@/hooks/useDialogFocus";
import { useTranslation } from "@/lib/i18n";

const NO_CV = "__no-cv__";

/**
 * Asks which CV a new document follows, or none (it then holds its own details). Used by every
 * document that can follow a CV: letters and email signatures.
 */
export function CvPickerDialog({ cvs, onPick, onClose, busy, error, copy, testIdPrefix }: {
    cvs: CvChoice[];
    onPick: (cvId: string | null) => void;
    onClose: () => void;
    busy: boolean;
    error: boolean;
    copy: { title: string; hint: string; noCv: string; noCvHint: string; create: string; error: string };
    /** Prefix for the dialog's test ids and radio group name. */
    testIdPrefix: string;
}) {
    const { t } = useTranslation();
    const ref = useDialogFocus<HTMLDivElement>(true, onClose);
    const [cvId, setCvId] = useState(cvs[0]?.id ?? NO_CV);
    const choices = useMemo<CvChoice[]>(() => [...cvs, { id: NO_CV, label: copy.noCv, detail: copy.noCvHint }], [cvs, copy.noCv, copy.noCvHint]);
    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-surface-2/80 backdrop-blur-md" onClick={onClose} />
            <div ref={ref} role="dialog" aria-modal="true" aria-label={copy.title} className="glass-panel relative w-full max-w-2xl rounded-2xl p-6 shadow-2xl" data-testid={`${testIdPrefix}-picker`}>
                <h2 className="text-lg font-bold text-strong">{copy.title}</h2>
                <p className="mt-2 text-sm text-mid">{copy.hint}</p>
                <CvChoiceGrid choices={choices} value={cvId} onChange={setCvId} name={testIdPrefix} testIdPrefix={testIdPrefix} />
                {error && <p role="alert" className="mt-3 text-sm text-danger" data-testid={`${testIdPrefix}-picker-error`}>{copy.error}</p>}
                <div className="mt-5 flex justify-end gap-2">
                    <button type="button" onClick={onClose} className="rounded-xl border border-edge bg-surface-4 px-4 py-2 text-sm font-bold text-mid hover:border-faint hover:text-strong">{t("dashboard.cancel")}</button>
                    <button type="button" disabled={busy || !cvId} onClick={() => onPick(cvId === NO_CV ? null : cvId)} data-testid={`${testIdPrefix}-create`} className="flex items-center gap-2 rounded-xl bg-accent px-4 py-2 text-sm font-bold text-surface-2 hover:bg-accent-soft disabled:opacity-60">
                        {busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                        {copy.create}
                    </button>
                </div>
            </div>
        </div>
    );
}
