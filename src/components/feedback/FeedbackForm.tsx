"use client";

import { useId, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fieldClass } from "@/components/ui/input";
import { APP_VERSION } from "@/lib/app-version";
import { MAX_COMMENT_LENGTH, normalizeFeedbackEmail, sendFeedbackMessage, type FeedbackRating, type FeedbackTrigger } from "@/lib/feedback/message";
import { useTranslation } from "@/lib/i18n";

interface FeedbackFormProps {
    trigger: FeedbackTrigger;
    /** Set when the person already answered the yes/no question: the comment is then optional. */
    rating?: FeedbackRating | null;
    /** The question above the text box. */
    prompt: string;
    onSent: () => void;
    /** Shown beside Send, e.g. "Skip" after a yes/no answer. */
    secondary?: { label: string; onClick: () => void };
    testId: string;
}

/** A message to EngineCV, written here and sent without an account. */
export function FeedbackForm({ trigger, rating = null, prompt, onSent, secondary, testId }: FeedbackFormProps) {
    const { t, locale } = useTranslation();
    const id = useId();
    const [comment, setComment] = useState("");
    const [email, setEmail] = useState("");
    const [state, setState] = useState<"idle" | "sending" | "failed" | "bad-email">("idle");

    const canSend = (rating !== null || comment.trim() !== "") && state !== "sending";

    const submit = async () => {
        const address = normalizeFeedbackEmail(email);
        if (address === null) {
            setState("bad-email");
            return;
        }
        setState("sending");
        const sent = await sendFeedbackMessage({ rating, comment: comment.trim(), email: address ?? null, trigger, locale, version: APP_VERSION });
        if (sent) onSent();
        else setState("failed");
    };

    return (
        <form
            // The email check below shows the app's own message instead of the browser's bubble.
            noValidate
            className="space-y-3"
            data-testid={testId}
            onSubmit={(event) => {
                event.preventDefault();
                if (canSend) void submit();
            }}
        >
            <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-strong">{prompt}</span>
                <textarea
                    value={comment}
                    onChange={(event) => setComment(event.target.value)}
                    maxLength={MAX_COMMENT_LENGTH}
                    rows={3}
                    data-testid={`${testId}-comment`}
                    className={fieldClass("resize-y leading-6")}
                />
            </label>
            <label className="block">
                <span className="mb-1.5 block text-xs text-mid">{t("feedbackForm.emailLabel")}</span>
                <input
                    type="email"
                    value={email}
                    onChange={(event) => {
                        setEmail(event.target.value);
                        if (state === "bad-email") setState("idle");
                    }}
                    autoComplete="email"
                    aria-invalid={state === "bad-email"}
                    aria-describedby={state === "bad-email" ? `${id}-email-error` : undefined}
                    data-testid={`${testId}-email`}
                    className={fieldClass()}
                />
            </label>
            {state === "bad-email" && <p id={`${id}-email-error`} role="alert" className="text-xs text-danger">{t("feedbackForm.emailInvalid")}</p>}
            {state === "failed" && <p role="alert" className="text-xs text-danger" data-testid={`${testId}-error`}>{t("feedbackForm.error")}</p>}
            <p className="text-xs leading-5 text-faint">{t("feedbackForm.privacy")}</p>
            <div className="flex flex-wrap items-center gap-2">
                <Button type="submit" size="sm" disabled={!canSend} data-testid={`${testId}-send`}>
                    {state === "sending" && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                    {state === "sending" ? t("feedbackForm.sending") : t("feedbackForm.send")}
                </Button>
                {secondary && (
                    <Button type="button" variant="ghost" size="sm" onClick={secondary.onClick} data-testid={`${testId}-secondary`}>
                        {secondary.label}
                    </Button>
                )}
            </div>
        </form>
    );
}
