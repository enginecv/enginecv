import { afterEach, describe, expect, it, vi } from "vitest";

// adsConfig reads the environment when the module loads, so each case imports the route fresh.
async function loadRoute(env: Record<string, string>) {
    vi.resetModules();
    for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
    return import("./route");
}

const PUBLISHER = {
    NEXT_PUBLIC_ADSENSE_CLIENT: "ca-pub-1234567890123456",
    NEXT_PUBLIC_CMP_SCRIPT_SRC: "https://fundingchoicesmessages.google.com/i/pub-1234567890123456",
};

afterEach(() => {
    vi.unstubAllEnvs();
});

describe("/ads.txt", () => {
    it("is not served while ads are off, even with a publisher ID configured", async () => {
        const { GET } = await loadRoute({ ...PUBLISHER, NEXT_PUBLIC_ENABLE_ADS: "false" });
        const response = GET();
        expect(response.status).toBe(404);
        expect(await response.text()).toBe("");
    });

    it("lists the publisher once ads are switched on", async () => {
        const { GET } = await loadRoute({ ...PUBLISHER, NEXT_PUBLIC_ENABLE_ADS: "true" });
        const response = GET();
        expect(response.status).toBe(200);
        expect(await response.text()).toBe("google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n");
    });
});
