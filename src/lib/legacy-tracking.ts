/**
 * Clean-up of what earlier versions left in the browser. EngineCV sets no
 * tracking cookies and asks for no consent: it runs no ads and no analytics of
 * its own.
 */

/** Where earlier versions kept the ad (and before that, analytics) consent choice. */
export const LEGACY_CONSENT_STORAGE_KEY = "enginecv-consent";

const LEGACY_COOKIE_NAMES = new Set(["_ga", "_gid", "enginecv_ref", "enginecv_ref_pending"]);

function isLegacyTrackingCookie(name: string): boolean {
    return LEGACY_COOKIE_NAMES.has(name) || name.startsWith("_ga_");
}

function browserStorage(): Storage | null {
    try {
        return typeof window === "undefined" ? null : window.localStorage;
    } catch {
        return null;
    }
}

/** The host itself plus every parent domain an analytics script could have used. */
export function cookieDomainsFor(hostname: string): Array<string | null> {
    const domains: Array<string | null> = [null];
    const parts = hostname.split(".");
    for (let index = 0; index < parts.length - 1; index += 1) {
        domains.push(`.${parts.slice(index).join(".")}`);
    }
    return domains;
}

/**
 * Removes what earlier versions left behind: Google Analytics cookies, the
 * referral cookies and the stored consent choice. Only first-party cookies can
 * be removed from page script; third-party cookies are up to the browser.
 */
export function purgeLegacyTracking(
    doc: Pick<Document, "cookie"> & { location: Pick<Location, "hostname"> } = document,
    storage: Pick<Storage, "removeItem"> | null = browserStorage(),
) {
    const names = doc.cookie
        .split(";")
        .map((part) => part.split("=")[0]?.trim() ?? "")
        .filter((name) => name && isLegacyTrackingCookie(name));

    for (const name of new Set(names)) {
        for (const domain of cookieDomainsFor(doc.location.hostname)) {
            doc.cookie = `${name}=; Max-Age=0; Path=/${domain ? `; Domain=${domain}` : ""}; SameSite=Lax`;
        }
    }

    try {
        storage?.removeItem(LEGACY_CONSENT_STORAGE_KEY);
    } catch {
        // Storage unavailable: nothing to remove.
    }
}
