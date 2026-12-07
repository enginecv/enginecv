"use client";

import { useState } from "react";
import { MessageSquare, Star, ThumbsDown, ThumbsUp, X } from "lucide-react";
import { FeedbackForm } from "@/components/feedback/FeedbackForm";
import { APP_VERSION } from "@/lib/app-version";
import { sendFeedbackMessage, type FeedbackRating } from "@/lib/feedback/message";
import { useTranslation } from "@/lib/i18n";
import { dismissExportSupportPrompt, useExportSupportPromptStore } from "@/lib/preferences/export-support";
import { ENGINECV_REPO_URL, getKofiUrl } from "@/lib/support";
import { Button, buttonVariants } from "@/components/ui/button";

const SECONDARY_LINK =
    "inline-flex h-8 items-center rounded-lg px-3 text-xs text-mid transition-colors hover:bg-edge/60 hover:text-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

const CARD_CLASS = "fixed bottom-4 right-4 z-40 w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-edge bg-surface-3 p-4 shadow-lg";

/**
 * The first export's card: did EngineCV do what you needed? A yes or no is sent as soon as the
 * card closes; a comment and an email address are optional and go with it.
 */
function FeedbackQuestion({ onClose }: { onClose: () => void }) {
    const { t, locale } = useTranslation();
    const [rating, setRating] = useState<FeedbackRating | null>(null);
    const [sent, setSent] = useState(false);

    // Closing after a yes or no still counts the answer; closing before it sends nothing.
    const close = () => {
        if (rating && !sent) void sendFeedbackMessage({ rating, comment: "", email: null, trigger: "export", locale, version: APP_VERSION });
        onClose();
    };

    return (
        <div data-testid="export-feedback-card" className={CARD_CLASS}>
            <div className="flex items-start gap-3">
                <MessageSquare className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                <p className="flex-1 text-sm font-medium leading-6 text-strong">
                    {sent ? t("feedbackForm.sent") : t("feedbackForm.question")}
                </p>
                <Button type="button" onClick={close} aria-label={t("export.supportPrompt.close")} data-testid="export-feedback-close" variant="ghost" size="icon-xs" className="-mr-1 -mt-1">
                    <X className="h-4 w-4" aria-hidden="true" />
                </Button>
            </div>
            {!sent && rating === null && (
                <div className="mt-3 flex gap-2 pl-7">
                    <Button type="button" size="sm" variant="secondary" onClick={() => setRating("yes")} data-testid="export-feedback-yes">
                        <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />{t("feedbackForm.yes")}
                    </Button>
                    <Button type="button" size="sm" variant="secondary" onClick={() => setRating("no")} data-testid="export-feedback-no">
                        <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />{t("feedbackForm.no")}
                    </Button>
                </div>
            )}
            {!sent && rating !== null && (
                <div className="mt-3 pl-7">
                    <FeedbackForm
                        trigger="export"
                        rating={rating}
                        prompt={rating === "yes" ? t("feedbackForm.promptYes") : t("feedbackForm.promptNo")}
                        onSent={() => setSent(true)}
                        secondary={{ label: t("feedbackForm.skip"), onClick: close }}
                        testId="export-feedback-form"
                    />
                </div>
            )}
        </div>
    );
}

/**
 * Non-blocking card shown after a successful export milestone: the feedback question the first
 * time, a thank-you with ways to support EngineCV after that. A live region, not a dialog: it
 * never takes focus and never sits in the export flow.
 */
export function ExportSupportCard({ onFeedback }: { onFeedback: () => void }) {
    const { t } = useTranslation();
    const visible = useExportSupportPromptStore((state) => state.visible);
    const mode = useExportSupportPromptStore((state) => state.mode);
    const hide = useExportSupportPromptStore((state) => state.hide);

    return (
        <div role="status" aria-live="polite" className="print:hidden">
            {visible && mode === "feedback" && <FeedbackQuestion onClose={hide} />}
            {visible && mode === "support" && (
                <div
                    data-testid="export-support-card"
                    className={CARD_CLASS}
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
                        <button
                            type="button"
                            onClick={() => {
                                hide();
                                onFeedback();
                            }}
                            data-testid="export-support-feedback"
                            className={SECONDARY_LINK}
                        >
                            {t("export.supportPrompt.feedback")}
                        </button>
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
