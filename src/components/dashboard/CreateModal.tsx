"use client";

import { useCallback, useId, useRef } from "react";
import Link from "next/link";
import { StartOptions } from "@/components/dashboard/StartOptions";
import { Dialog, DialogClose } from "@/components/ui/dialog";
import { useTranslation } from "@/lib/i18n";
import { localizedPath } from "@/lib/i18n/locales";
import type { StartPathId } from "@/lib/onboarding/start-paths";
import { isAppOnly } from "@/lib/hosted";
import { TOOLS_PATH } from "@/lib/tools/registry";

// e2e suites address the dialog's options by these ids.
const CREATE_MODAL_TEST_IDS: Partial<Record<StartPathId, string>> = {
    blank: "create-resume-from-scratch",
    example: "create-resume-from-example",
    ai: "create-resume-from-ai",
    linkedin: "create-resume-from-linkedin",
    europass: "create-resume-from-europass",
    github: "create-resume-from-github",
    json: "create-resume-import-json",
};

export function CreateModal({
    open,
    onClose,
    onSelect,
    onImportJson,
    focusId,
}: {
    open: boolean;
    onClose: () => void;
    /** Every start path except JSON, which this dialog handles with its own file input. */
    onSelect: (id: Exclude<StartPathId, "json">) => void;
    onImportJson: (file: File) => void;
    focusId?: StartPathId | null;
}) {
    const { t, locale } = useTranslation();
    const jsonInputRef = useRef<HTMLInputElement>(null);
    const titleId = useId();

    const handleSelect = useCallback((id: StartPathId) => {
        if (id === "json") jsonInputRef.current?.click();
        else onSelect(id);
    }, [onSelect]);

    if (!open) return null;

    return (
        <Dialog onClose={onClose} aria-labelledby={titleId} className="max-h-[90vh] max-w-lg overflow-y-auto p-6 sm:p-8">
                <DialogClose onClick={onClose} />

                <h2 id={titleId} className="text-xl font-semibold text-strong mb-2">{t("dashboard.createTitle")}</h2>
                <p className="text-faint text-sm mb-6">{t("dashboard.createSubtitle")}</p>

                <StartOptions
                    layout="stack"
                    testIdPrefix="create-resume"
                    testIds={CREATE_MODAL_TEST_IDS}
                    onSelect={handleSelect}
                    focusId={focusId}
                />

                {!isAppOnly() && (
                    <Link
                        href={localizedPath(TOOLS_PATH, locale)}
                        data-testid="create-resume-all-tools"
                        className="mt-3 block pt-1 text-center text-xs text-faint transition-colors hover:text-strong"
                    >
                        {t("dashboard.allFreeTools")}
                    </Link>
                )}

                <input
                    ref={jsonInputRef}
                    type="file"
                    accept=".pdf,.json,application/json"
                    data-testid="create-resume-import-json-input"
                    className="hidden"
                    onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) onImportJson(file);
                        e.target.value = "";
                    }}
                />
        </Dialog>
    );
}
