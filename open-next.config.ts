import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Serve prerendered pages from Worker static assets instead of re-rendering
// them on request. Build-time-only routes (anything that reads the filesystem
// during `next build`) cannot render inside the Workers runtime. Read-only cache: only valid while nothing uses ISR or
// revalidation.
// Only this build is enginecv.app: it alone counts exports and accepts in-app
// feedback (see src/lib/hosted.ts). The build command inherits this variable.
// ENGINECV_HOSTED=false deploys a fork without it.
process.env.NEXT_PUBLIC_HOSTED = process.env.ENGINECV_HOSTED === "false" ? "false" : "true";

const baseConfig = defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
});

const cloudflareConfig = {
  ...baseConfig,
  buildCommand: "npm run build:cf-next",
};

export default cloudflareConfig;
