import { adsConfig, isAdsConfigured } from "@/lib/ads";
import { adsTxtContent } from "@/lib/ads-txt";

export const dynamic = "force-static";

export function GET() {
    // Declares an authorized ad seller, so it only exists while ads are switched on.
    const content = isAdsConfigured() ? adsTxtContent(adsConfig.client) : null;
    return new Response(content, {
        status: content ? 200 : 404,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
}
