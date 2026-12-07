import { getCloudflareContext } from "@opennextjs/cloudflare";
import { NextResponse } from "next/server";
import { refuseUnlessAdmin } from "@/lib/admin-auth";
import { listFeedback } from "@/lib/feedback/store";

export const dynamic = "force-dynamic";

/** Every stored feedback message, newest first, for the owner (same token as the referral report). */
export async function GET(request: Request) {
    const { env } = getCloudflareContext();
    const refused = refuseUnlessAdmin(request, env?.REFERRAL_ADMIN_TOKEN);
    if (refused) return refused;
    if (!env?.REFERRALS) return new NextResponse("REFERRALS KV not bound", { status: 503 });

    const messages = await listFeedback(env.REFERRALS);
    return NextResponse.json({
        total: messages.length,
        yes: messages.filter((message) => message.rating === "yes").length,
        no: messages.filter((message) => message.rating === "no").length,
        messages,
    });
}
