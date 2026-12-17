import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useClientPreferencesStore } from "@/lib/preferences/store";
import { SelfHostedLinks, SelfHostedNote } from "./SelfHosted";

beforeEach(() => {
    localStorage.clear();
    useClientPreferencesStore.getState().hydrate();
});
afterEach(() => vi.unstubAllEnvs());

it("says where CVs are until dismissed, on a self-hosted copy", () => {
    vi.stubEnv("NODE_ENV", "production");
    render(<><SelfHostedNote /><SelfHostedLinks /></>);
    expect(screen.getByTestId("self-hosted-note")).toHaveTextContent("saved in this browser, not on the server");
    expect(screen.getByRole("link", { name: /see all releases/ })).toHaveAttribute("href", "https://github.com/enginecv/enginecv/releases");
    fireEvent.click(screen.getByTestId("self-hosted-note-close"));
    expect(screen.queryByTestId("self-hosted-note")).toBeNull();
    expect(useClientPreferencesStore.getState().preferences.onboarding.browserNoteHidden).toBe(true);
});

it("shows nothing anywhere else", () => {
    const { container } = render(<><SelfHostedNote /><SelfHostedLinks /></>);
    expect(container).toBeEmptyDOMElement();
});
