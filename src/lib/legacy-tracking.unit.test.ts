import { describe, expect, it } from "vitest";
import { LEGACY_CONSENT_STORAGE_KEY, purgeLegacyTracking } from "./legacy-tracking";

function memoryStorage(initial: Record<string, string> = {}) {
    const values = new Map(Object.entries(initial));
    return {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => void values.set(key, value),
        removeItem: (key: string) => void values.delete(key),
        values,
    };
}

/** Minimal cookie jar that honours Max-Age=0 deletions per name/domain. */
function fakeDocument(hostname: string, cookies: Array<{ name: string; domain?: string }>) {
    const jar = new Map(cookies.map((cookie) => [`${cookie.name}|${cookie.domain ?? ""}`, cookie]));
    const writes: string[] = [];
    return {
        location: { hostname },
        writes,
        jar,
        get cookie() {
            return [...jar.values()].map((cookie) => `${cookie.name}=x`).join("; ");
        },
        set cookie(value: string) {
            writes.push(value);
            const name = value.split("=")[0];
            const domain = /Domain=([^;]+)/.exec(value)?.[1] ?? "";
            if (/Max-Age=0/.test(value)) jar.delete(`${name}|${domain}`);
        },
    };
}

describe("purgeLegacyTracking", () => {
    it("expires analytics and referral cookies on the host and its parent domains", () => {
        const doc = fakeDocument("www.enginecv.app", [
            { name: "_ga", domain: ".enginecv.app" },
            { name: "_ga_ABC123", domain: ".enginecv.app" },
            { name: "_gid", domain: ".enginecv.app" },
            { name: "enginecv_ref" },
            { name: "enginecv_ref_pending" },
            { name: "enginecv-locale" },
        ]);

        purgeLegacyTracking(doc, memoryStorage());

        expect([...doc.jar.values()].map((cookie) => cookie.name)).toEqual(["enginecv-locale"]);
        expect(doc.writes.some((write) => write.startsWith("enginecv-locale="))).toBe(false);
    });

    it("removes the consent choice earlier versions stored, whatever its format", () => {
        for (const value of [JSON.stringify({ analyticsStorage: "granted" }), JSON.stringify({ version: 2, ads: "denied", decidedAt: "2026-09-16T00:00:00.000Z" })]) {
            const storage = memoryStorage({ [LEGACY_CONSENT_STORAGE_KEY]: value, "enginecv-preferences": "{}" });
            purgeLegacyTracking(fakeDocument("localhost", []), storage);
            expect([...storage.values.keys()]).toEqual(["enginecv-preferences"]);
        }
    });
});
