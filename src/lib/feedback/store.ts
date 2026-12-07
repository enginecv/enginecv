import type { FeedbackMessage } from "./message";

export const FEEDBACK_KEY_PREFIX = "feedback:";
/** Messages delete themselves after a year, email addresses with them. */
export const FEEDBACK_RETENTION_SECONDS = 365 * 24 * 60 * 60;

export interface StoredFeedback extends FeedbackMessage {
    /** ISO time the message arrived. */
    at: string;
}

export interface FeedbackKv {
    get(key: string): Promise<string | null>;
    put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
    list(options: { prefix: string; cursor?: string }): Promise<{ keys: Array<{ name: string }>; cursor?: string; list_complete?: boolean }>;
}

/** Keys sort by arrival time; the random tail keeps two messages in the same millisecond apart. */
export async function saveFeedback(kv: FeedbackKv, message: FeedbackMessage, now = new Date()): Promise<string> {
    const at = now.toISOString();
    const key = `${FEEDBACK_KEY_PREFIX}${at}-${crypto.randomUUID().slice(0, 8)}`;
    const record: StoredFeedback = { at, ...message };
    await kv.put(key, JSON.stringify(record), { expirationTtl: FEEDBACK_RETENTION_SECONDS });
    return key;
}

/** Every stored message, newest first. */
export async function listFeedback(kv: FeedbackKv): Promise<StoredFeedback[]> {
    const records: StoredFeedback[] = [];
    let cursor: string | undefined;
    do {
        const page = await kv.list({ prefix: FEEDBACK_KEY_PREFIX, cursor });
        for (const { name } of page.keys) {
            const value = await kv.get(name);
            if (!value) continue;
            try {
                records.push(JSON.parse(value) as StoredFeedback);
            } catch {
                // A value that is not JSON was not written here; skip it.
            }
        }
        cursor = page.list_complete ? undefined : page.cursor;
    } while (cursor);
    return records.sort((a, b) => b.at.localeCompare(a.at));
}
