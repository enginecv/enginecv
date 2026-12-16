import { afterEach, describe, expect, it, vi } from "vitest";
import robots from "@/app/robots";
import { APP_ONLY_REDIRECTS, isAppOnly } from "./hosted";
import { letterTipHref } from "./letters/tips";
import { recordSuccessfulExport } from "./preferences/export-support";
import { articleHref } from "./site";
import { invisibleEntries } from "./storage-registry/registry";
import { getKofiUrl } from "./support";

function build(nodeEnv: string, hosted: string) {
    vi.stubEnv("NODE_ENV", nodeEnv);
    vi.stubEnv("NEXT_PUBLIC_HOSTED", hosted);
}

afterEach(() => vi.unstubAllEnvs());

describe("isAppOnly", () => {
    it.each([
        ["production", "", true],
        ["production", "false", true],
        ["production", "true", false],
        ["development", "", false],
    ])("%s with hosted=%j is %s", (nodeEnv, hosted, expected) => {
        build(nodeEnv, hosted);
        expect(isAppOnly()).toBe(expected);
    });
});

describe("a self-hosted build", () => {
    it("redirects temporarily, so a browser never remembers it", () => {
        expect(APP_ONLY_REDIRECTS.every((redirect) => redirect.destination === "/dashboard" && !redirect.permanent)).toBe(true);
    });

    it("keeps search engines out, links articles to enginecv.app and asks for nothing", () => {
        build("production", "");
        expect(robots().rules).toEqual({ userAgent: "*", disallow: "/" });
        expect(articleHref("/guides/skills")).toBe("https://enginecv.app/guides/skills");
        expect(letterTipHref("german")).toMatch(/^https:\/\/enginecv\.app\/blog\//);
        expect(getKofiUrl("self-hosted")).toBe("https://ko-fi.com/safetimamovic");
        expect(recordSuccessfulExport()).toBe(false);
        expect(invisibleEntries()).toEqual([]);
    });
});
