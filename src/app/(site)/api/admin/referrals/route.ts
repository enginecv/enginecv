import { getCloudflareContext } from "@opennextjs/cloudflare";
import { NextResponse } from "next/server";
import { refuseUnlessAdmin } from "@/lib/admin-auth";
import { listReferralCounts } from "@/lib/referral";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
    const { env } = getCloudflareContext();
    const refused = refuseUnlessAdmin(request, env?.REFERRAL_ADMIN_TOKEN);
    if (refused) return refused;

    if (!env?.REFERRALS) {
        return new NextResponse("REFERRALS KV not bound", { status: 503 });
    }

    const counts = await listReferralCounts(env.REFERRALS);
    const sorted = Object.entries(counts).sort(([, a], [, b]) => b - a);

    // Hits, not unique visitors: since 022 no visitor data is kept for deduplication.
    return NextResponse.json({
        totalHits: sorted.reduce((sum, [, n]) => sum + n, 0),
        hits: Object.fromEntries(sorted),
    });
}
