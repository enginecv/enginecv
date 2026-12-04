"use client";

import { Star, X } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { dismissExportSupportPrompt, useExportSupportPromptStore } from "@/lib/preferences/export-support";
import { ENGINECV_REPO_URL, getKofiUrl } from "@/lib/support";
import { Button, buttonVariants } from "@/components/ui/button";

const SECONDARY_LINK =
    "inline-flex h-8 items-center rounded-lg px-3 text-xs text-mid transition-colors hover:bg-edge/60 hover:text-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

/**
 * Non-blocking thank-you card shown after a successful export milestone.
 * A live region, not a dialog: it never takes focus and never sits in the export flow.
 */
export function ExportSupportCard() {
    const { t } = useTranslation();
    const visible = useExportSupportPromptStore((state) => state.visible);
    const hide = useExportSupportPromptStore((state) => state.hide);

    return (
        <div role="status" aria-live="polite" className="print:hidden">
            {visible && (
                <div
                    data-testid="export-support-card"
                    className="fixed bottom-4 right-4 z-40 w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-edge bg-surface-3 p-4 shadow-lg"
                >
                    <div className="flex items-start gap-3">
                        <Star className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                        <p className="text-sm leading-6 text-bright">{t("export.supportPrompt.message")}</p>
                        <Button
                            type="button"
                            onClick={hide}
                            aria-label={t("export.supportPrompt.close")}
                            data-testid="export-support-close"
                            variant="ghost" size="icon-xs" className="-mr-1 -mt-1"
                        >
                            <X className="h-4 w-4" aria-hidden="true" />
                        </Button>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-2 pl-7">
                        <a
                            href={ENGINECV_REPO_URL}
                            target="_blank"
                            rel="noreferrer"
                            onClick={hide}
                            data-testid="export-support-star"
                            className={buttonVariants({ size: "sm" })}
                        >
                            {t("export.supportPrompt.star")}
                        </a>
                        <a
                            href={`${ENGINECV_REPO_URL}/issues/new/choose`}
                            target="_blank"
                            rel="noreferrer"
                            onClick={hide}
                            data-testid="export-support-feedback"
                            className={SECONDARY_LINK}
                        >
                            {t("export.supportPrompt.feedback")}
                        </a>
                        <a
                            href={getKofiUrl("export")}
                            target="_blank"
                            rel="noreferrer"
                            onClick={hide}
                            data-testid="export-support-kofi"
                            className={SECONDARY_LINK}
                        >
                            {t("export.supportPrompt.link")}
                        </a>
                        <Button
                            type="button"
                            onClick={() => {
                                dismissExportSupportPrompt();
                                hide();
                            }}
                            data-testid="export-support-dismiss"
                            variant="ghost" size="sm"
                        >
                            {t("export.supportPrompt.dontShowAgain")}
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
}
