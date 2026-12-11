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
