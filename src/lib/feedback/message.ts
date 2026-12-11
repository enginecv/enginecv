import { normalizeLandingPath } from "@/lib/analytics/export-event";
import { DEFAULT_LOCALE, PREFIXED_LOCALES } from "@/lib/i18n/locales";
import { isHostedDeployment } from "@/lib/hosted";

/**
 * A feedback message written in the app, sent to EngineCV's own endpoint. It is the only
 * thing EngineCV stores that a person typed: what they chose to write, an email address
 * only if they gave one, and coarse context reduced to allow-listed tokens. No IP, no
 * user agent, no cookie, no CV content. Shared by the browser (send) and the route
 * (validate).
 */

export const FEEDBACK_ENDPOINT = "/api/feedback";
export const MAX_FEEDBACK_BODY_BYTES = 4096;
export const MAX_COMMENT_LENGTH = 2000;
const MAX_EMAIL_LENGTH = 254;

export type FeedbackRating = "yes" | "no";
/** Where the message was written: the card after an export, or the feedback dialog. */
export type FeedbackTrigger = "export" | "dialog";

export interface FeedbackMessage {
    rating: FeedbackRating | null;
    comment: string;
    email: string | null;
    trigger: FeedbackTrigger;
    locale: string;
    /** The page the message was sent from, ids removed ("/editor"). */
    page: string;
    version: string;
}

const LOCALES: readonly string[] = [DEFAULT_LOCALE, ...PREFIXED_LOCALES];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VERSION_PATTERN = /^[0-9a-z.+-]{1,32}$/i;

/** Trims, normalises and caps an email the person typed; empty is no email. Null when it is not an address. */
export function normalizeFeedbackEmail(raw: string): string | null | undefined {
    const email = raw.trim();
    if (email === "") return undefined;
    return email.length <= MAX_EMAIL_LENGTH && EMAIL_PATTERN.test(email) ? email : null;
}

/** Validates an untrusted body; null means reject it. A message needs a rating or a comment. */
export function parseFeedbackMessage(body: unknown): FeedbackMessage | null {
    if (typeof body !== "object" || body === null) return null;
    const { rating, comment, email, trigger, locale, page, version } = body as Record<string, unknown>;

    if (rating !== undefined && rating !== null && rating !== "yes" && rating !== "no") return null;
    if (comment !== undefined && typeof comment !== "string") return null;
    const text = (comment ?? "").trim();
    if (text.length > MAX_COMMENT_LENGTH) return null;
    if (!rating && text === "") return null;

    let address: string | null = null;
    if (email !== undefined && email !== null) {
        if (typeof email !== "string") return null;
        const normalized = normalizeFeedbackEmail(email);
        if (normalized === null) return null;
        address = normalized ?? null;
    }

    return {
        rating: rating === "yes" || rating === "no" ? rating : null,
        comment: text,
        email: address,
        trigger: trigger === "export" ? "export" : "dialog",
        locale: typeof locale === "string" && LOCALES.includes(locale) ? locale : "other",
        page: normalizeLandingPath(page) ?? "other",
        version: typeof version === "string" && VERSION_PATTERN.test(version) ? version : "unknown",
    };
}

/** Sends a message; resolves true once EngineCV has stored it. Outside enginecv.app nothing is sent. */
export async function sendFeedbackMessage(message: Omit<FeedbackMessage, "page"> & { page?: string }): Promise<boolean> {
    if (!isHostedDeployment()) return false;
    try {
        const response = await fetch(FEEDBACK_ENDPOINT, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...message, page: message.page ?? window.location.pathname }),
            credentials: "omit",
        });
        return response.ok;
    } catch {
        return false;
    }
}
