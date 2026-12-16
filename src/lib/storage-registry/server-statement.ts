import { isAppOnly } from "@/lib/hosted";

/**
 * What EngineCV holds outside the browser, shown on the Your data page and
 * written into the data export. Keep in step with /privacy.
 */
const ENGINECV_APP_STATEMENT = [
    "yourData.server.noAccounts",
    "yourData.server.hosting",
    "yourData.server.analytics",
    "yourData.server.referrals",
    "yourData.server.ads",
    "yourData.server.contact",
] as const;

/** A self-hosted copy runs on someone else's server and sends nothing to enginecv.app. */
const SELF_HOSTED_STATEMENT = [
    "yourData.server.noAccounts",
    "yourData.server.selfHosted.logs",
    "yourData.server.selfHosted.nothingSent",
] as const;

export const SERVER_STATEMENT_KEYS = isAppOnly() ? SELF_HOSTED_STATEMENT : ENGINECV_APP_STATEMENT;
