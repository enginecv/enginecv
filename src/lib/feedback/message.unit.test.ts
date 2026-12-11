import { describe, expect, it, vi } from "vitest";
import { MAX_COMMENT_LENGTH, parseFeedbackMessage, sendFeedbackMessage } from "./message";
import { FEEDBACK_RETENTION_SECONDS, listFeedback, saveFeedback, type FeedbackKv } from "./store";

const BASE = { trigger: "export", locale: "de", page: "/editor/3f2a-uuid", version: "0.1.0" };

describe("parseFeedbackMessage", () => {
    it("keeps a rating, a comment and an email, and drops the id from the page", () => {
        expect(parseFeedbackMessage({ ...BASE, rating: "no", comment: "  The PDF cut my photo.  ", email: " ana@example.com " })).toEqual({
            rating: "no",
            comment: "The PDF cut my photo.",
            email: "ana@example.com",
            trigger: "export",
            locale: "de",
            page: "/editor",
            version: "0.1.0",
        });
    });

    it("accepts a rating alone or a comment alone, but not neither", () => {
        expect(parseFeedbackMessage({ ...BASE, rating: "yes" })).toMatchObject({ rating: "yes", comment: "", email: null });
        expect(parseFeedbackMessage({ ...BASE, comment: "Add a Croatian UI" })).toMatchObject({ rating: null, comment: "Add a Croatian UI" });
        expect(parseFeedbackMessage({ ...BASE, comment: "   " })).toBeNull();
        expect(parseFeedbackMessage({ ...BASE, email: "ana@example.com" })).toBeNull();
    });

    it("rejects a bad rating, an overlong comment and an email that is not an address", () => {
        expect(parseFeedbackMessage({ ...BASE, rating: "maybe" })).toBeNull();
        expect(parseFeedbackMessage({ ...BASE, comment: "x".repeat(MAX_COMMENT_LENGTH + 1) })).toBeNull();
        expect(parseFeedbackMessage({ ...BASE, rating: "yes", email: "not an email" })).toBeNull();
        expect(parseFeedbackMessage({ ...BASE, rating: "yes", email: "" })).toMatchObject({ email: null });
        expect(parseFeedbackMessage("yes")).toBeNull();
    });

    it("reduces context to allow-listed tokens and never keeps anything else that was sent", () => {
        const parsed = parseFeedbackMessage({ rating: "yes", trigger: "anything", locale: "xx", page: "https://evil.example/a b", version: "<script>", ip: "1.2.3.4", cv: { name: "Ana" } });
        expect(parsed).toEqual({ rating: "yes", comment: "", email: null, trigger: "dialog", locale: "other", page: "other", version: "unknown" });
    });
});

function memoryKv(): FeedbackKv & { ttl: Map<string, number | undefined> } {
    const values = new Map<string, string>();
    const ttl = new Map<string, number | undefined>();
    return {
        ttl,
        get: async (key) => values.get(key) ?? null,
        put: async (key, value, options) => {
            values.set(key, value);
            ttl.set(key, options?.expirationTtl);
        },
        list: async ({ prefix }) => ({ keys: [...values.keys()].filter((key) => key.startsWith(prefix)).map((name) => ({ name })), list_complete: true }),
    };
}

describe("feedback store", () => {
    it("saves each message for a year and lists them newest first", async () => {
        const kv = memoryKv();
        const first = parseFeedbackMessage({ ...BASE, rating: "yes" })!;
        const second = parseFeedbackMessage({ ...BASE, comment: "Dark mode PDF?" })!;
        const key = await saveFeedback(kv, first, new Date("2026-12-01T10:00:00Z"));
        await saveFeedback(kv, second, new Date("2026-12-02T10:00:00Z"));
        await kv.put("count:hn", "4");

        expect(key).toMatch(/^feedback:2026-12-01T10:00:00\.000Z-[0-9a-f]{8}$/);
        expect(kv.ttl.get(key)).toBe(FEEDBACK_RETENTION_SECONDS);
        const listed = await listFeedback(kv);
        expect(listed.map((message) => message.comment)).toEqual(["Dark mode PDF?", ""]);
        expect(listed[1]).toMatchObject({ at: "2026-12-01T10:00:00.000Z", rating: "yes" });
    });
});

describe("sendFeedbackMessage", () => {
    const message = { rating: "yes" as const, comment: "", email: null, trigger: "export" as const, locale: "en", version: "1.0.0" };

    it("sends nothing outside enginecv.app (development and self-hosted builds)", async () => {
        const fetchSpy = vi.fn();
        vi.stubGlobal("fetch", fetchSpy);
        expect(await sendFeedbackMessage(message)).toBe(false);
        expect(fetchSpy).not.toHaveBeenCalled();
        vi.unstubAllGlobals();
    });

    it("posts the message on enginecv.app", async () => {
        vi.stubEnv("NEXT_PUBLIC_HOSTED", "true");
        const fetchSpy = vi.fn(() => Promise.resolve(new Response(null, { status: 204 })));
        vi.stubGlobal("fetch", fetchSpy);
        expect(await sendFeedbackMessage(message)).toBe(true);
        expect(fetchSpy).toHaveBeenCalledWith("/api/feedback", expect.objectContaining({ method: "POST" }));
        vi.unstubAllGlobals();
        vi.unstubAllEnvs();
    });
});
