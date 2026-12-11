import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.PLAYWRIGHT_PORT ?? 3100);
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
    testDir: "./e2e",
    globalSetup: "./e2e/global-setup.ts",
    globalTeardown: "./e2e/global-teardown.ts",
    fullyParallel: false,
    retries: process.env.CI ? 2 : 0,
    workers: process.env.CI ? 1 : undefined,
    timeout: 30_000,
    expect: {
        timeout: 5_000,
    },
    reporter: "list",
    use: {
        baseURL,
        trace: "on-first-retry",
    },
    webServer: [
        {
            command: `npm run dev -- --port ${PORT}`,
            url: baseURL,
            reuseExistingServer: !process.env.CI,
            timeout: 120_000,
        },
    ],
    projects: [
        {
            name: "chromium",
            testIgnore: ["**/parse-pdf.spec.ts"],
            use: {
                ...devices["Desktop Chrome"],
            },
        },
        // Launch smoke test on the other engines. Opt in (PLAYWRIGHT_CROSS_BROWSER=1) because they need
        // `npx playwright install webkit firefox` first.
        ...(process.env.PLAYWRIGHT_CROSS_BROWSER
            ? (["webkit", "firefox"] as const).map((engine) => ({
                name: engine,
                testMatch: "**/smoke-launch.spec.ts",
                use: {
                    ...devices[engine === "webkit" ? "Desktop Safari" : "Desktop Firefox"],
                },
            }))
            : []),
        {
            name: "parse",
            testMatch: "**/parse-pdf.spec.ts",
            timeout: 180_000,
            use: {
                ...devices["Desktop Chrome"],
            },
        },
    ],
});
