import { getCloudflareContext } from "@opennextjs/cloudflare";
import { MAX_FEEDBACK_BODY_BYTES, parseFeedbackMessage } from "@/lib/feedback/message";
import { saveFeedback } from "@/lib/feedback/store";

export const dynamic = "force-dynamic";

/**
 * Stores one feedback message written in the app. Kept in the site's KV namespace under
 * "feedback:" for a year; nothing about the sender is read (no IP, user agent, cookie or
 * country). Answers 204 when stored, 400 for a body that is not a valid message, and 503
 * when storage is unavailable, so the form can say the message did not arrive.
 */
export async function POST(request: Request) {
    let body: unknown;
    try {
        const text = await request.text();
        if (text.length > MAX_FEEDBACK_BODY_BYTES) return new Response(null, { status: 413 });
        body = JSON.parse(text);
    } catch {
        return new Response(null, { status: 400 });
    }

    const message = parseFeedbackMessage(body);
    if (!message) return new Response(null, { status: 400 });

    try {
        const { env } = getCloudflareContext();
        if (!env?.REFERRALS) return new Response(null, { status: 503 });
        await saveFeedback(env.REFERRALS, message);
    } catch (error) {
        console.error("[EngineCV] Could not store feedback.", error);
        return new Response(null, { status: 503 });
    }
    return new Response(null, { status: 204 });
}
