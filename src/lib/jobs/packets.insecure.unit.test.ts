import { afterEach, expect, it, vi } from "vitest";
import { sha256Hex } from "./packets";

afterEach(() => vi.unstubAllGlobals());

it("hashes the same on plain http, where browsers leave out crypto.subtle", async () => {
    const text = "Prijava za posao, Čačak ✓";
    const expected = await sha256Hex(text);
    vi.stubGlobal("crypto", {});
    expect(await sha256Hex(text)).toBe(expected);
});
