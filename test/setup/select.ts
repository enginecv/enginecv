import { fireEvent, screen, within } from "@testing-library/react";

/**
 * Picks an option from a SelectField (Radix Select) the way a keyboard user would: open the menu
 * from its trigger, then choose the option by its visible name. The menu is portalled to the body,
 * so options are looked up on the whole screen.
 */
export async function chooseOption(trigger: HTMLElement, name: string | RegExp) {
    fireEvent.keyDown(trigger, { key: "Enter" });
    const listbox = await screen.findByRole("listbox");
    fireEvent.click(within(listbox).getByRole("option", { name }));
}
