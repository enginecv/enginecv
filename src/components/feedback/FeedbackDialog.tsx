"use client";

import { useEffect, useMemo, useState } from "react";
import { Bug, CheckCircle2, Lightbulb, Sparkles, X } from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import {
    buildFeedbackMailto,
    buildFeedbackUrl,
    type FeedbackContext,
    type FeedbackKind,
    type RedactionFlags,
} from "@/lib/feedback/buildFeedbackUrl";
import { FEEDBACK_MAILTO, FEEDBACK_REPO } from "@/lib/feedback/constants";
import { detectUserAgent } from "@/lib/feedback/userAgent";
import { APP_VERSION } from "@/lib/app-version";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { isHostedDeployment } from "@/lib/hosted";
import { FeedbackForm } from "./FeedbackForm";

interface Props {
    onClose: () => void;
}

type RedactionKey = keyof RedactionFlags;

export function FeedbackDialog({ onClose }: Props) {
    const { t, locale } = useTranslation();
    const [kind, setKind] = useState<FeedbackKind | null>(null);
    const [sent, setSent] = useState(false);
    const [redactions, setRedactions] = useState<RedactionFlags>({});
    const [resolvedUA, setResolvedUA] = useState<string>(() =>
        typeof navigator !== "undefined" ? navigator.userAgent : "",
    );

    useEffect(() => {
        let cancelled = false;
        detectUserAgent().then((ua) => {
            if (!cancelled && ua) setResolvedUA(ua);
        });
        return () => {
            cancelled = true;
        };
    }, []);

    const ctx = useMemo<FeedbackContext>(() => {
        if (typeof window === "undefined") {
            return { version: APP_VERSION, userAgent: "", viewport: "", route: "", locale };
        }
        return {
            version: APP_VERSION,
            userAgent: resolvedUA,
            viewport: `${window.innerWidth}x${window.innerHeight}`,
            route: window.location.pathname,
            locale,
        };
    }, [locale, resolvedUA]);

    const toggle = (key: RedactionKey) =>
        setRedactions((prev) => ({ ...prev, [key]: !prev[key] }));

    const handleOpenGithub = () => {
        if (!kind) return;
        const url = buildFeedbackUrl(kind, ctx, FEEDBACK_REPO, redactions);
        window.open(url, "_blank", "noopener");
        onClose();
    };

    const handleOpenEmail = () => {
        if (!kind) return;
        const url = buildFeedbackMailto(kind, ctx, FEEDBACK_MAILTO, redactions);
        window.location.href = url;
        onClose();
    };

    const kindCards: { id: FeedbackKind; icon: typeof Bug; label: string; desc: string }[] = [
        { id: "bug", icon: Bug, label: t("feedback.kindBug"), desc: t("feedback.kindBugDesc") },
        { id: "quirk", icon: Sparkles, label: t("feedback.kindQuirk"), desc: t("feedback.kindQuirkDesc") },
        { id: "feature", icon: Lightbulb, label: t("feedback.kindIdea"), desc: t("feedback.kindIdeaDesc") },
    ];

    const contextRows: { id: RedactionKey; label: string; value: string }[] = [
        { id: "version", label: t("feedback.fieldVersion"), value: ctx.version },
        { id: "userAgent", label: t("feedback.fieldBrowser"), value: ctx.userAgent },
        { id: "viewport", label: t("feedback.fieldViewport"), value: ctx.viewport },
        { id: "route", label: t("feedback.fieldRoute"), value: ctx.route },
        { id: "locale", label: t("feedback.fieldLocale"), value: ctx.locale },
    ];


    return (
        <Dialog onClose={onClose} aria-labelledby="feedback-dialog-title" className="p-6 max-w-xl max-h-[90dvh] overflow-y-auto">
            <Button
                type="button"
                onClick={onClose}
                aria-label={t("feedback.cancel")}
                variant="ghost" size="icon-xs" className="absolute top-3 right-3"
            >
                <X className="w-5 h-5" />
            </Button>

            <h2 id="feedback-dialog-title" className="text-lg font-semibold text-strong mb-1">
                {t("feedback.dialogTitle")}
            </h2>
            {/* "Write to us below": only where the message box exists. */}
            {isHostedDeployment() && (
                <p className="text-sm text-faint mb-5 leading-relaxed">
                    {t("feedback.dialogSubtitle")}
                </p>
            )}

            {!kind && isHostedDeployment() && (
                <div className="mb-6">
                    {sent ? (
                        <p role="status" className="flex items-center gap-2 rounded-lg border border-success-line bg-success-tint p-3 text-sm text-strong" data-testid="feedback-direct-sent">
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                            {t("feedbackForm.sent")}
                        </p>
                    ) : (
                        <FeedbackForm trigger="dialog" prompt={t("feedbackForm.promptDialog")} onSent={() => setSent(true)} testId="feedback-direct" />
                    )}
                </div>
            )}

            {!kind ? (
                <>
                <p className="mb-3 border-t border-edge pt-5 text-sm text-mid">{t("feedbackForm.technicalHeading")}</p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {kindCards.map((card) => {
                        const Icon = card.icon;
                        return (
                            <button
                                key={card.id}
                                type="button"
                                onClick={() => setKind(card.id)}
                                data-testid={`feedback-kind-${card.id}`}
                                className="text-left p-4 rounded-xl border border-edge bg-surface-1 hover:border-faint transition-colors"
                            >
                                <Icon className="w-5 h-5 text-accent mb-2" />
                                <p className="text-sm font-semibold text-strong">{card.label}</p>
                                <p className="text-xs text-faint mt-1 leading-relaxed">
                                    {card.desc}
                                </p>
                            </button>
                        );
                    })}
                </div>
                </>
            ) : (
                <>
                    <div className="mb-5">
                        <p className="text-xs text-faint mb-2">
                            {t("feedback.contextHeading")}
                        </p>
                        <p className="text-xs text-faint mb-3 leading-relaxed">
                            {t("feedback.contextDescription")}
                        </p>
                        {kind === "feature" ? (
                            <p className="text-sm text-faint p-3 rounded-lg bg-surface-1 border border-edge">
                                {t("feedback.featureNoContext")}
                            </p>
                        ) : (
                            <div className="space-y-2">
                                {contextRows.map((row) => (
                                    <label
                                        key={row.id}
                                        className="flex items-start gap-3 p-3 rounded-lg bg-surface-1 border border-edge cursor-pointer"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={!redactions[row.id]}
                                            onChange={() => toggle(row.id)}
                                            className="mt-0.5"
                                        />
                                        <div className="flex-1 min-w-0">
                                            <p className="text-xs text-faint">{row.label}</p>
                                            <p className="text-sm text-strong truncate" title={row.value}>
                                                {row.value || "—"}
                                            </p>
                                        </div>
                                    </label>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
                        <Button
                            type="button"
                            onClick={() => setKind(null)}
                            variant="ghost"
                        >
                            {t("feedback.back")}
                        </Button>
                        <Button
                            type="button"
                            onClick={handleOpenEmail}
                            variant="secondary"
                        >
                            {t("feedback.openEmail")}
                        </Button>
                        <Button
                            type="button"
                            onClick={handleOpenGithub}
                            data-testid="feedback-open-github"
                        >
                            {t("feedback.openGithub")}
                        </Button>
                    </div>
                </>
            )}
        </Dialog>
    );
}
