import { readdirSync } from "node:fs";
import path from "node:path";
import { Globe } from "lucide-react";
import { describe, expect, it } from "vitest";
import { BRAND_ICONS } from "./brand-icons";
import { allLinkIcons, EMAIL_ICON_SETS, EMAIL_ICON_VERSION, linkIconComponent, linkIconKey, SOCIAL_ICON_MAP } from "./link-icons";
import { CUSTOM_ICON_LUCIDE_MAP } from "./lucide-icons";

describe("link icons", () => {
    it("picks from the network name when the choice is auto", () => {
        expect(linkIconKey("LinkedIn", "auto")).toBe("social-linkedin");
        expect(linkIconKey("Dribbble", "auto")).toBe("social-dribbble");
        expect(linkIconKey("Python", "auto")).toBe("brand-python");
        expect(linkIconKey("My blog", "auto")).toBe("lucide-globe");
    });

    it("uses an explicit choice, brand or generic", () => {
        expect(linkIconKey("Anything", "brand:python")).toBe("brand-python");
        expect(linkIconKey("Anything", "briefcase")).toBe("lucide-briefcase");
        expect(linkIconKey("Anything", "not-an-icon")).toBe("lucide-globe");
    });

    it("draws the same icon the key names, so the editor and the emailed image agree", () => {
        expect(linkIconComponent("LinkedIn", "auto")).toBe(SOCIAL_ICON_MAP.LinkedIn);
        expect(linkIconComponent("Anything", "brand:python")).toBe(BRAND_ICONS.python.Comp);
        expect(linkIconComponent("Anything", "briefcase")).toBe(CUSTOM_ICON_LUCIDE_MAP.briefcase);
        expect(linkIconComponent("My blog")).toBe(Globe);
    });

    it("gives every network in the add-a-link list its own icon, not a globe, where one exists", () => {
        for (const name of ["GitLab", "Kaggle", "Medium", "Discord", "Bluesky", "Stack Overflow", "WhatsApp"]) expect(linkIconKey(name)).toBe(`social-${name.toLowerCase().replace(/ /g, "-")}`);
    });

    it("has an image for every key a link can resolve to", () => {
        const keys = new Set(allLinkIcons().map((entry) => entry.key));
        for (const name of [...Object.keys(SOCIAL_ICON_MAP), "Dribbble", "Kaggle", "Medium", "My blog"]) expect(keys.has(linkIconKey(name))).toBe(true);
        for (const value of Object.keys(CUSTOM_ICON_LUCIDE_MAP)) expect(keys.has(linkIconKey("x", value))).toBe(true);
        for (const key of Object.keys(BRAND_ICONS)) expect(keys.has(linkIconKey("x", `brand:${key}`))).toBe(true);
    });
});

describe("hosted email icons", () => {
    it.each([...EMAIL_ICON_SETS])("has a %s PNG for every icon (run scripts/generate-email-icons.ts after adding icons)", (style) => {
        const files = new Set(readdirSync(path.join(process.cwd(), "public", "email-icons", EMAIL_ICON_VERSION, style)));
        const missing = allLinkIcons().map((entry) => `${entry.key}.png`).filter((file) => !files.has(file));
        expect(missing).toEqual([]);
    });
});
