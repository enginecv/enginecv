import { expect, test } from "@playwright/test";

/**
 * A running self-hosted copy. Start one, then pass its address. Use the computer's network address
 * (http://192.168.…) to cover plain http as well; localhost counts as secure and skips that test.
 *
 *   npm run build && npm start
 *   PLAYWRIGHT_SELF_HOSTED_URL=http://192.168.1.20:3000 npx playwright test
 */
test("shows only the app", async ({ page, request }) => {
    for (const path of ["/", "/de", "/blog", "/bs/blog/nivo-jezika-u-cv-u", "/privacy", "/impressum", "/tools", "/cv-templates"]) {
        const response = await request.get(path, { maxRedirects: 0 });
        expect(response.status(), path).toBe(307);
        expect(response.headers().location, path).toMatch(/\/dashboard$/);
    }
    for (const path of ["/your-data", "/schema/authoring/v1.json", "/agent/enginecv/SKILL.md", "/logo.svg"]) {
        expect((await request.get(path, { maxRedirects: 0 })).status(), path).toBe(200);
    }
    expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /\n");

    await page.goto("/your-data");
    await expect(page.getByText("This copy sends no page statistics")).toBeVisible();
    await expect(page.getByText("Cloudflare")).toHaveCount(0);
    for (const href of ["/privacy", "/terms", "/contact", "/blog"]) await expect(page.locator(`a[href="${href}"]`)).toHaveCount(0);
});

test("says where CVs are, once, and contacts nobody else", async ({ page, baseURL }) => {
    const elsewhere: string[] = [];
    page.on("request", (request) => {
        if (/^https?:/.test(request.url()) && !request.url().startsWith(baseURL!)) elsewhere.push(request.url());
    });
    await page.goto("/");
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByTestId("self-hosted-note")).toContainText("not on the server");
    await expect(page.getByTestId("self-hosted-links")).toContainText(/v\d+\.\d+\.\d+/);
    await page.getByTestId("self-hosted-note-close").click();
    await page.reload();
    await expect(page.getByTestId("self-hosted-links")).toBeVisible();
    await expect(page.getByTestId("self-hosted-note")).toHaveCount(0);
    expect(elsewhere).toEqual([]);
});

test("explains what plain http blocks", async ({ page }) => {
    await page.goto("/dashboard");
    test.skip(await page.evaluate(() => window.isSecureContext), "Only plain http on a network address is limited.");
    await page.getByTestId("dashboard-sidebar-workspace").click();
    await expect(page.getByTestId("workspace-needs-https")).toContainText("over https or on localhost");

    await page.goto("/your-data");
    const card = page.getByTestId("your-data-download");
    await card.getByRole("checkbox").check();
    await card.locator("input[type=password]").fill("a long test password");
    await card.getByRole("button", { name: "Download", exact: false }).last().click();
    await expect(card.getByRole("alert")).toContainText("over https or on localhost");

    // Copying has no modern API here, but works all the same.
    await page.goto("/dashboard");
    await page.getByTestId("dashboard-new-resume").click();
    await page.getByTestId("create-resume-from-ai").click();
    await page.getByTestId("paste-from-ai-copy-instructions").click();
    await page.getByTestId("paste-from-ai-input").click();
    await page.keyboard.press("ControlOrMeta+V");
    await expect(page.getByTestId("paste-from-ai-input")).toHaveValue(/enginecv\.authoring\/v1/);
});
