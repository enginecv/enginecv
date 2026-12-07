"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { AlertTriangle, ArrowRight, CheckCircle2, FileText, Loader2, XCircle } from "lucide-react";
import { CollapsibleImportSection } from "@/components/import/CollapsibleImportSection";
import { Button } from "@/components/ui/button";
import { FileDropZone } from "@/components/ui/file-drop-zone";
import { useTranslation } from "@/lib/i18n";
import { localizedPath } from "@/lib/i18n/locales";
import { useRouteLocale } from "@/lib/i18n/route-locale";
import { galleryTemplatePath } from "@/lib/templates/gallery";
import { checkAtsReadability, type AtsCheck, type AtsCheckStatus, type AtsReport } from "@/lib/tools/ats-check";
import { MAX_ATS_PDF_BYTES, PdfReadError, readPdfLayout, type PdfReadFailure } from "@/lib/tools/read-pdf-layout";
import type { ToolPanelProps } from "./ToolPanelSlot";

type Failure = PdfReadFailure | "too-large";

type State =
    | { step: "idle"; failure?: Failure }
    | { step: "reading" }
    | { step: "result"; report: AtsReport; fileName: string };

const STATUS_ICON: Record<AtsCheckStatus, { Icon: typeof CheckCircle2; className: string }> = {
    pass: { Icon: CheckCircle2, className: "text-success" },
    warn: { Icon: AlertTriangle, className: "text-warning" },
    fail: { Icon: XCircle, className: "text-danger" },
};

const FAILURE_KEYS: Record<Failure, string> = {
    "too-large": "tools.ats.errorTooLarge",
    "not-pdf": "tools.ats.errorNotPdf",
    encrypted: "tools.ats.errorEncrypted",
    unreadable: "tools.ats.errorUnreadable",
};

function CheckRow({ check }: { check: AtsCheck }) {
    const { t } = useTranslation();
    const { Icon, className } = STATUS_ICON[check.status];
    const values = { ...check.values, sections: (check.missing ?? []).map((section) => t(`tools.ats.section.${section}`)).join(", ") };

    return (
        <li className="flex gap-3 py-3" data-testid={`ats-check-${check.id}`} data-status={check.status}>
            <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${className}`} aria-hidden="true" />
            <div className="min-w-0">
                <p className="text-sm font-medium text-strong">
                    <span className="sr-only">{t(`tools.ats.status.${check.status}`)}: </span>
                    {t(`tools.ats.check.${check.id}.title`)}
                </p>
                <p className="mt-1 text-sm leading-6 text-mid">{t(`tools.ats.check.${check.id}.${check.status}${check.reason ? `.${check.reason}` : ""}`, values)}</p>
            </div>
        </li>
    );
}

/** Reads a PDF CV in the browser and lists what an applicant tracking system would trip on. */
export function AtsCheckPanel({ labelledBy }: ToolPanelProps) {
    const { t } = useTranslation();
    const locale = useRouteLocale() ?? "en";
    const [state, setState] = useState<State>({ step: "idle" });
    // A newer file wins over a slower, older one.
    const session = useRef(0);

    const check = async (file: File) => {
        const current = ++session.current;
        setState({ step: "reading" });
        try {
            const layout = await readPdfLayout(file);
            if (current !== session.current) return;
            setState({ step: "result", report: checkAtsReadability(layout.pages, layout.pageCount), fileName: file.name });
        } catch (error) {
            if (current !== session.current) return;
            setState({ step: "idle", failure: error instanceof PdfReadError ? error.failure : "unreadable" });
        }
    };

    return (
        <div aria-labelledby={labelledBy} role={labelledBy ? "region" : undefined} data-testid="ats-panel">
            {state.step === "idle" && (
                <div className="space-y-4">
                    <FileDropZone
                        testId="ats"
                        icon={FileText}
                        label={t("tools.ats.dropZoneLabel")}
                        hint={t("tools.ats.dropZoneHint")}
                        browseLabel={t("tools.ats.dropZoneBrowse")}
                        accept=".pdf,application/pdf"
                        maxBytes={MAX_ATS_PDF_BYTES}
                        onFiles={([file]) => void check(file)}
                        onTooLarge={() => setState({ step: "idle", failure: "too-large" })}
                    />
                    {state.failure && (
                        <p role="alert" className="rounded-xl border border-danger/40 bg-danger-tint px-4 py-3 text-sm text-strong" data-testid="ats-error">
                            {t(FAILURE_KEYS[state.failure])}
                        </p>
                    )}
                </div>
            )}

            {state.step === "reading" && (
                <div role="status" className="flex min-h-40 items-center justify-center rounded-xl border border-edge bg-surface-1 p-8 text-center">
                    <div>
                        <Loader2 className="mx-auto h-6 w-6 animate-spin text-accent" aria-hidden="true" />
                        <p className="mt-4 text-sm text-bright">{t("tools.ats.reading")}</p>
                    </div>
                </div>
            )}

            {state.step === "result" && (() => {
                const { report } = state;
                const passed = report.checks.filter((entry) => entry.status === "pass").length;
                return (
                    <div className="space-y-5" data-testid="ats-result">
                        <div role="status">
                            <p className="truncate text-xs text-faint">{state.fileName}</p>
                            <p className="mt-1 text-lg font-semibold text-strong" data-testid="ats-summary">
                                {t("tools.ats.summary", { passed, total: report.checks.length })}
                            </p>
                        </div>

                        <ul className="divide-y divide-edge rounded-xl border border-edge bg-surface-1 px-4">
                            {report.checks.map((entry) => <CheckRow key={entry.id} check={entry} />)}
                        </ul>

                        {report.text.trim() && (
                            <CollapsibleImportSection
                                title={t("tools.ats.parsedTitle")}
                                subtitle={t("tools.ats.parsedSubtitle")}
                                count={t("tools.ats.words", { count: report.wordCount })}
                                testId="ats-parsed-text"
                            >
                                {/* Focusable so keyboard users can scroll a long text. */}
                                <pre tabIndex={0} aria-label={t("tools.ats.parsedTitle")} className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-surface-2 p-3 font-mono text-xs leading-5 text-bright focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50">
                                    {report.text}
                                </pre>
                            </CollapsibleImportSection>
                        )}

                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                            <Button variant="secondary" onClick={() => setState({ step: "idle" })} data-testid="ats-check-another">
                                {t("tools.ats.checkAnother")}
                            </Button>
                            <Link
                                href={localizedPath(galleryTemplatePath("ats-plain"), locale)}
                                className="group inline-flex items-center gap-1.5 text-sm font-medium text-accent"
                            >
                                {t("tools.ats.startClean")}
                                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                            </Link>
                        </div>
                    </div>
                );
            })()}
        </div>
    );
}
