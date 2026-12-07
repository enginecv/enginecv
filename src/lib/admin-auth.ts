import { NextResponse } from "next/server";

/**
 * Checks the bearer token of an admin report route against REFERRAL_ADMIN_TOKEN.
 * Returns the response to send when access is refused, or null when the caller may proceed.
 */
export function refuseUnlessAdmin(request: Request, expected: string | undefined): NextResponse | null {
    if (!expected) return new NextResponse("Admin token not configured", { status: 503 });
    const auth = request.headers.get("authorization");
    if (!auth?.startsWith("Bearer ") || auth.slice("Bearer ".length).trim() !== expected) {
        return new NextResponse("Unauthorized", { status: 401 });
    }
    return null;
}
