import { fireEvent, screen } from "@testing-library/react";

/** Opens a dropdown the way a keyboard user does and returns its options. */
export function openOptions(testId: string) {
    fireEvent.keyDown(screen.getByTestId(testId), { key: "ArrowDown" });
    return screen.getAllByRole("option");
}

export function pickOption(testId: string, value: string) {
    const option = openOptions(testId).find((item) => item.getAttribute("data-value") === value);
    if (!option) throw new Error(`${testId} has no option "${value}"`);
    fireEvent.keyDown(option, { key: "Enter" });
}
