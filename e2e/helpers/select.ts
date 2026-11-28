import type { Locator, Page } from "@playwright/test";

/** Picks the option with the given value from a SelectField: opens its menu, then clicks the option. */
export async function chooseOption(page: Page, trigger: Locator, value: string) {
    await trigger.click();
    await page.getByRole("listbox").locator(`[role="option"][data-value="${value}"]`).click();
}
