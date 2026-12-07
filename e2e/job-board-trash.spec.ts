import { expect, test, type Locator, type Page } from "@playwright/test";

async function addJob(page: Page, company: string, role: string) {
    const dialog = page.getByTestId("add-job-dialog");
    await dialog.getByTestId("add-job-company").fill(company);
    await dialog.getByTestId("add-job-role").fill(role);
    await dialog.getByTestId("add-job-save").click();
    await page.getByTestId("job-details-close").click();
    await expect(page.getByTestId("job-details")).toBeHidden();
}

/** Picks a card up with a real pointer; the caller moves it and lets go. */
async function pickUp(page: Page, card: Locator) {
    const box = (await card.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 10, { steps: 4 });
    // dnd-kit measures drop targets once the drag starts.
    await page.waitForTimeout(150);
}

async function moveOnto(page: Page, target: Locator) {
    const box = (await target.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 12 });
    await page.waitForTimeout(150);
}

test.describe("job board trash", () => {
    test.beforeEach(async ({ page }) => {
        await page.goto("/dashboard?tab=jobs");
        await page.getByTestId("jobs-empty-add").click();
        await addJob(page, "Acme", "Designer");
        await expect(page.getByTestId("job-board")).toBeVisible();
    });

    test("shows a trash can only while dragging, trashes the dropped job and undoes it", async ({ page }) => {
        const card = page.getByTestId("job-card").filter({ hasText: "Designer" });
        await expect(page.getByTestId("job-board-trash")).toHaveCount(0);

        await pickUp(page, card);
        const trash = page.getByTestId("job-board-trash");
        await expect(trash).toBeVisible();
        await moveOnto(page, trash);
        await expect(trash).toHaveAttribute("data-over", "true");
        await page.mouse.up();

        await expect(trash).toHaveCount(0);
        await expect(page.getByTestId("job-card")).toHaveCount(0);
        await expect(page.getByTestId("jobs-trash-undo")).toContainText("Moved Designer · Acme to the trash.");
        await expect(page.getByTestId("jobs-open-trash")).toBeVisible();

        await page.getByTestId("jobs-trash-undo-button").click();
        await expect(page.getByTestId("job-column-saved").getByText("Designer")).toBeVisible();
        await expect(page.getByTestId("jobs-trash-undo")).toHaveCount(0);
        await expect(page.getByTestId("jobs-open-trash")).toHaveCount(0);
    });

    test("still moves a job to another column, and a drop elsewhere trashes nothing", async ({ page }) => {
        const card = page.getByTestId("job-card").filter({ hasText: "Designer" });
        await pickUp(page, card);
        await moveOnto(page, page.getByTestId("job-column-applied"));
        await page.mouse.up();
        await expect(page.getByTestId("job-column-applied").getByText("Designer")).toBeVisible();

        await pickUp(page, page.getByTestId("job-card"));
        await page.mouse.move(5, 5, { steps: 8 });
        await page.mouse.up();
        await expect(page.getByTestId("job-column-applied").getByText("Designer")).toBeVisible();
        await expect(page.getByTestId("jobs-trash-undo")).toHaveCount(0);
    });
});
