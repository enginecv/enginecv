/**
 * True only in the official enginecv.app build. Everywhere else (`npm run dev`,
 * `npm run build` for self-hosting, tests) EngineCV sends nothing to its own
 * server: no export count and no in-app feedback.
 *
 * Switched on by open-next.config.ts for the Cloudflare build, never in
 * .env.production, which every `next build` reads. Set ENGINECV_HOSTED=false
 * to deploy a fork to Cloudflare without it.
 */
export function isHostedDeployment(): boolean {
    return process.env.NEXT_PUBLIC_HOSTED === "true";
}

/**
 * A production build that is not enginecv.app, such as a self-hosted copy: only the app, without the
 * landing page, articles and legal pages, which are about enginecv.app. `npm run dev` shows everything;
 * so does a production build with NEXT_PUBLIC_HOSTED=true.
 */
export function isAppOnly(): boolean {
    return process.env.NODE_ENV === "production" && !isHostedDeployment();
}

/**
 * What a self-hosted copy serves. Any other address opens the dashboard, so a new public page stays out
 * until it is listed here. Addresses with a dot are files.
 */
const APP_PATHS = ["dashboard", "editor", "letters", "templates", "your-data", "api"];

export const APP_ONLY_REDIRECTS = ["/", `/:path((?!(?:${APP_PATHS.join("|")})(?:/|$)|.*\\.).*)`].map((source) => ({
    source,
    destination: "/dashboard",
    permanent: false,
}));
