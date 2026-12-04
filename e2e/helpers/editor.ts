import { expect, type Page } from "@playwright/test";

/**
 * The editor's URL changes before its page has mounted (in dev it is a separate
 * chunk), so a shortcut pressed right after `toHaveURL(/\/editor\//)` can land
 * before the keyboard listeners exist and be lost. The header's Search button
 * renders with the editor, so once it shows, Ctrl/Cmd+K is listened for.
 */
export async function waitForEditorShortcuts(page: Page) {
    await expect(page.getByRole("button", { name: /^Search/ })).toBeVisible({ timeout: 20_000 });
}
