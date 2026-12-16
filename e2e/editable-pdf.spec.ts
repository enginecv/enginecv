import { expect, test, type Page } from "@playwright/test";
import { extractText } from "unpdf";
import { createQaFullResume } from "../src/lib/qa/sample-resumes";
import { createCvFromHub } from "./helpers/import-hub";

/** Exports the open CV as PDF: what the print window holds, saved the way "Save as PDF" saves it. */
async function exportPdf(page: Page, editable: boolean): Promise<Buffer> {
    await page.getByTestId("export-menu-button").first().click();
    await page.getByTestId("export-format-pdf").click();
    const editableSwitch = page.getByTestId("export-pdf-editable");
    if ((await editableSwitch.getAttribute("aria-checked")) !== String(editable)) await editableSwitch.click();
    const popupPromise = page.waitForEvent("popup");
    await page.getByTestId("export-confirm-button").click();
    const popup = await popupPromise;
    await popup.waitForFunction(() => (window as unknown as { printed?: boolean }).printed === true);
    const pdf = await popup.pdf({ preferCSSPageSize: true, printBackground: true });
    await popup.close();
    return pdf;
}

test("a PDF exported from EngineCV opens for editing again", async ({ page, context }) => {
    test.setTimeout(120_000);
    // The print dialog cannot be driven: note the call, and keep the app from closing the window before it is saved.
    await context.addInitScript(() => {
        window.print = () => { (window as unknown as { printed?: boolean }).printed = true; };
        window.close = () => {};
    });

    await page.goto("/dashboard");
    const resume = createQaFullResume();
    await page.getByTestId("dashboard-import-resume-input").setInputFiles({
        name: "cv.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(resume)),
    });
    await createCvFromHub(page);
    await expect(page.locator(".resume-page").first()).toContainText(resume.basics.name.split(" ")[0]);
    const pages = await page.locator(".resume-page").count();

    const pdf = await exportPdf(page, true);
    const { text, totalPages } = await extractText(new Uint8Array(pdf), { mergePages: true });
    expect(totalPages).toBe(pages);
    expect(text).not.toContain("enginecv:cv1");

    await page.goto("/dashboard");
    await page.getByTestId("dashboard-import-resume-input").setInputFiles({ name: "my-cv.pdf", mimeType: "application/pdf", buffer: pdf });
    await expect(page.getByTestId("import-hub-batch")).toContainText("my-cv.pdf");
    await createCvFromHub(page);
    await expect(page.locator(".resume-page").first()).toContainText(resume.basics.name.split(" ")[0]);
    await expect(page.locator(".resume-page")).toHaveCount(pages);

    // With the switch off, the PDF is an ordinary one and says so on import.
    const plain = await exportPdf(page, false);
    await page.goto("/dashboard");
    await page.getByTestId("dashboard-import-resume-input").setInputFiles({ name: "plain.pdf", mimeType: "application/pdf", buffer: plain });
    await expect(page.getByTestId("import-hub-error")).toContainText("no EngineCV or Europass data");
});
