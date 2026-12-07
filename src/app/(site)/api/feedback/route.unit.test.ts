import { beforeEach, describe, expect, it, vi } from "vitest";

const kv = { put: vi.fn(async () => {}), get: vi.fn(), list: vi.fn() };
let bound = true;
vi.mock("@opennextjs/cloudflare", () => ({ getCloudflareContext: () => ({ env: bound ? { REFERRALS: kv } : {} }) }));

const { POST } = await import("./route");

function post(body: string) {
    return POST(new Request("http://localhost/api/feedback", { method: "POST", body, headers: { "x-forwarded-for": "1.2.3.4", "user-agent": "Test" } }));
}

describe("POST /api/feedback", () => {
    beforeEach(() => {
        kv.put.mockClear();
        bound = true;
    });

    it("stores a valid message without anything about the sender", async () => {
        const response = await post(JSON.stringify({ rating: "no", comment: "Photo was cut", locale: "en", page: "/editor/abc", trigger: "export" }));
        expect(response.status).toBe(204);
        expect(kv.put).toHaveBeenCalledOnce();
        const stored = JSON.parse((kv.put.mock.calls[0] as unknown[])[1] as string);
        expect(stored).toMatchObject({ rating: "no", comment: "Photo was cut", page: "/editor" });
        expect(JSON.stringify(stored)).not.toMatch(/1\.2\.3\.4|Test/);
    });

    it("rejects an empty or malformed message and an oversized body without storing", async () => {
        expect((await post(JSON.stringify({ comment: "" }))).status).toBe(400);
        expect((await post("{not json")).status).toBe(400);
        expect((await post(JSON.stringify({ comment: "x".repeat(5000) }))).status).toBe(413);
        expect(kv.put).not.toHaveBeenCalled();
    });

    it("says the message did not arrive when storage is unavailable", async () => {
        bound = false;
        expect((await post(JSON.stringify({ rating: "yes" }))).status).toBe(503);
    });
});
