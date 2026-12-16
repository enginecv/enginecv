import { readFile } from "node:fs/promises";
import { expect, test, type Browser, type Page } from "@playwright/test";

const LONG = "I have led design for public services used by two million people, and I would like to bring that experience to your team in Berlin, where the work touches daily life.";

/** A PDF as a word processor makes it: an address block, a date, wrapped paragraphs and a signature. */
async function makePdf(browser: Browser, body: string): Promise<Buffer> {
    const page = await browser.newPage();
    await page.setContent(`<html><body style="font:11pt Arial;margin:0">${body}</body></html>`);
    const pdf = await page.pdf({ format: "A4", margin: { top: "20mm", bottom: "20mm", left: "25mm", right: "25mm" } });
    await page.close();
    return pdf;
}

async function openLetters(page: Page) {
    await page.goto("/dashboard?tab=letters");
    await expect(page.getByTestId("letters-import-input")).toBeAttached();
}

/** Drops a file anywhere on the page, as a drag from the desktop does. */
async function dropFile(page: Page, name: string, text: string) {
    const transfer = await page.evaluateHandle(([fileName, content]) => {
        const data = new DataTransfer();
        data.items.add(new File([content], fileName));
        return data;
    }, [name, text]);
    await page.dispatchEvent("body", "dragenter", { dataTransfer: transfer });
    await expect(page.getByTestId("dashboard-drop-overlay")).toBeVisible();
    await page.dispatchEvent("body", "drop", { dataTransfer: transfer });
}

test("a letter PDF becomes a new letter, and nothing leaves the browser", async ({ page, browser }) => {
    const pdf = await makePdf(browser, `
        <p>Amina Hodzic<br>Titova 1, Sarajevo</p><p>Acme Ltd<br>1 High Street</p><p>18 November 2026</p>
        <p><b>Application for Product Designer</b></p><p>Dear Ms Novak,</p><p>${LONG}</p><p>${LONG}</p>
        <ul><li>Design systems</li><li>User research</li></ul><p>Kind regards,</p><p>Amina Hodzic</p>`);
    await openLetters(page);
    const sent: string[] = [];
    page.on("request", (request) => { if (request.postData()?.includes("Novak")) sent.push(request.url()); });

    await page.getByTestId("letters-import-input").setInputFiles({ name: "Acme letter.pdf", mimeType: "application/pdf", buffer: pdf });
    const summary = page.getByTestId("letter-import-summary");
    await expect(summary).toContainText("Application for Product Designer");
    await expect(summary).toContainText("Dear Ms Novak,");
    await expect(summary).toContainText("Kind regards,");
    await expect(page.getByTestId("letter-import-left-out")).toContainText("1 High Street");
    await page.getByTestId("letters-cv-create").click();

    await expect(page).toHaveURL(/\/letters\/[^/]+$/);
    const letter = page.getByTestId("letter-page").first();
    await expect(letter).toContainText("Dear Ms Novak,");
    await expect(letter.getByText(LONG)).toHaveCount(2);
    // Chrome draws bullets as shapes, so the items come back as paragraphs of their own.
    await expect(letter.getByText("Design systems", { exact: true })).toBeVisible();
    await expect(letter.getByText("User research", { exact: true })).toBeVisible();
    expect(sent).toEqual([]);
});

test("a letter saved as JSON and dropped among the CVs opens the letter import", async ({ page }) => {
    await openLetters(page);
    await page.getByTestId("letter-new").click();
    await expect(page).toHaveURL(/\/letters\/[^/]+$/);
    const firstUrl = page.url();
    await page.getByTestId("export-menu-button").click();
    await page.getByTestId("export-format-json").click();
    const download = page.waitForEvent("download");
    await page.getByTestId("export-confirm-button").click();
    const json = await readFile(await (await download).path(), "utf8");

    await page.goto("/dashboard?tab=resumes");
    await expect(page.getByTestId("dashboard-import-resume-input")).toBeAttached();
    await dropFile(page, "letter.json", json);
    await expect(page.getByTestId("letter-import-summary")).toContainText("Dear Hiring Manager,");
    await page.getByTestId("letters-cv-create").click();
    await expect(page).toHaveURL(/\/letters\/[^/]+$/);
    expect(page.url()).not.toBe(firstUrl);
});

test("files open the right import, whichever tab or window they land in", async ({ page, browser }) => {
    const letter = await makePdf(browser, `<p>Dear Ms Novak,</p><p>${LONG}</p><p>Kind regards,</p>`);
    const letterFile = { name: "letter.pdf", mimeType: "application/pdf", buffer: letter };

    // A letter PDF chosen among the CVs.
    await page.goto("/dashboard?tab=resumes");
    await page.getByTestId("dashboard-import-resume-input").setInputFiles(letterFile);
    await expect(page.getByTestId("letter-import-summary")).toContainText("Dear Ms Novak,");
    await expect(page.getByTestId("import-hub-dialog")).toBeHidden();

    // The same letter added inside the Import data window.
    await page.goto("/dashboard?start=linkedin");
    await page.getByTestId("import-hub-file-input").setInputFiles(letterFile);
    await expect(page.getByTestId("letter-import-summary")).toContainText("Dear Ms Novak,");
    await expect(page.getByTestId("import-hub-dialog")).toBeHidden();

    // A CV dropped among the letters.
    await openLetters(page);
    await dropFile(page, "cv.json", JSON.stringify({ basics: { name: "Amina Hodzic" }, experience: [], settings: {} }));
    await expect(page.getByTestId("import-hub-dialog")).toBeVisible();

    // A PDF that is neither says so instead of guessing.
    await page.goto("/dashboard?tab=resumes");
    await page.getByTestId("dashboard-import-resume-input").setInputFiles({ ...letterFile, name: "other.pdf", buffer: await makePdf(browser, "<p>Shopping list</p><p>Milk</p>") });
    await expect(page.getByTestId("import-hub-error")).toContainText("import it on the “Cover Letters” tab");
});

for (const layout of ["standard", "din5008"] as const) {
    test(`the app's own letter PDF (${layout}) reads back with its parts in place`, async ({ page, context }) => {
        await context.addInitScript(() => {
            window.print = () => { (window as unknown as { printed?: boolean }).printed = true; };
            window.close = () => {};
        });
        await openLetters(page);
        await page.getByTestId("letters-import-input").setInputFiles({
            name: "letter.json", mimeType: "application/json",
            buffer: Buffer.from(JSON.stringify({
                format: "enginecv.letter/v1", language: layout === "din5008" ? "de" : "en", layout,
                recipient: { name: "Ms Novak", address: "1 High Street\nLondon" }, subject: "Application for Product Designer",
                salutation: "Dear Ms Novak,", paragraphs: [LONG, "Short one.", LONG], closing: "Kind regards,", sender: { name: "Amina Hodzic", address: "Titova 1\nSarajevo" },
            })),
        });
        await page.getByTestId("letters-cv-create").click();
        await expect(page).toHaveURL(/\/letters\/[^/]+$/);
        await page.getByTestId("export-menu-button").click();
        await page.getByTestId("export-format-pdf").click();
        const popupPromise = page.waitForEvent("popup");
        await page.getByTestId("export-confirm-button").click();
        const popup = await popupPromise;
        await popup.waitForFunction(() => (window as unknown as { printed?: boolean }).printed === true);
        const pdf = await popup.pdf({ preferCSSPageSize: true, printBackground: true });
        await popup.close();

        await openLetters(page);
        await page.getByTestId("letters-import-input").setInputFiles({ name: "again.pdf", mimeType: "application/pdf", buffer: pdf });
        const summary = page.getByTestId("letter-import-summary");
        await expect(summary.locator("dd")).toHaveText(["Application for Product Designer", "Dear Ms Novak,", "3", "Kind regards,"]);
    });
}
