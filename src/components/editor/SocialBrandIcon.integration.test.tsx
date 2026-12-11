import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { SOCIAL_BRAND_ICONS } from "@/lib/icons/brand-icons";
import { SOCIAL_NETWORKS, SocialBrandIcon } from "./FormUtils";

// Networks that deliberately show the generic globe: no brand mark exists for them.
const GLOBE_NETWORKS = ["Portfolio Site", "Website", "Skype"];

describe("SocialBrandIcon", () => {
    afterEach(() => {
        cleanup();
    });

    it("draws every offered network inline, never as an image from another site", () => {
        for (const network of SOCIAL_NETWORKS) {
            const { container, unmount } = render(<SocialBrandIcon name={network} className="w-3 h-3" />);
            expect(container.querySelector("img"), network).toBeNull();
            expect(container.querySelector("svg"), network).not.toBeNull();
            unmount();
        }
    });

    it("has a bundled logo for every network except LinkedIn and the generic ones", () => {
        const missing = SOCIAL_NETWORKS.filter(
            (network) => network !== "LinkedIn" && !GLOBE_NETWORKS.includes(network) && !SOCIAL_BRAND_ICONS[network],
        );
        expect(missing).toEqual([]);
    });
});
