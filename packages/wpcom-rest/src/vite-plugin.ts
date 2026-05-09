import type { Plugin, ViteDevServer } from "vite";
import { type PrefetchResult, prefetchAll, WPCache } from "./cache.ts";
import { WPClient } from "./client.ts";

export interface WpcomDevOptions {
  blogId: number;
  /** Inject a custom WPClient (e.g. for tests). Defaults to a fresh one. */
  client?: WPClient;
  /** Mount path for the manual-refresh endpoint. Default `/__wp/refresh`. */
  refreshPath?: string;
  /** Optional callback after each prefetch (boot or refresh). */
  onPrefetch?: (result: PrefetchResult) => void;
}

const DEFAULT_REFRESH_PATH = "/__wp/refresh";

/**
 * `wpcomDev()` — Vite plugin that:
 *   1. Runs `prefetchAll` once on dev-server boot, populating an in-memory
 *      cache that route loaders read from instead of fetching live.
 *   2. Exposes `POST /__wp/refresh` (configurable) to re-run prefetch on
 *      demand and broadcasts a `wp-content-updated` HMR event so open tabs
 *      re-render.
 *
 * In production the plugin is a no-op; build-time prefetch is invoked from
 * the build's `defineConfig` async factory or by a higher-level integration.
 */
export function wpcomDev(opts: WpcomDevOptions): Plugin {
  const cache = new WPCache();
  const client = opts.client ?? new WPClient({ blogId: opts.blogId });
  const refreshPath = opts.refreshPath ?? DEFAULT_REFRESH_PATH;
  let lastPrefetch: PrefetchResult | null = null;

  async function refresh() {
    lastPrefetch = await prefetchAll({ client, cache });
    opts.onPrefetch?.(lastPrefetch);
    return lastPrefetch;
  }

  return {
    name: "@wpcrhub/wpcom-rest:dev",
    apply: "serve",
    async configureServer(server: ViteDevServer) {
      try {
        await refresh();
        console.log(
          `[wpcom-rest] prefetched ${lastPrefetch?.posts.length ?? 0} posts, ` +
            `${lastPrefetch?.pages.length ?? 0} pages, fingerprint ` +
            `${lastPrefetch?.fingerprint.slice(0, 10) ?? "?"}…`,
        );
      } catch (err) {
        console.warn(
          "[wpcom-rest] prefetch failed on dev boot — routes will fall through to live fetch:",
          err,
        );
      }

      server.middlewares.use(refreshPath, async (req, res, next: () => void) => {
        if (req.method !== "POST") return next();
        try {
          const result = await refresh();
          server.ws.send({
            type: "custom",
            event: "wp-content-updated",
            data: { fingerprint: result.fingerprint },
          });
          res.statusCode = 200;
          res.setHeader("content-type", "application/json");
          res.end(JSON.stringify({ ok: true, fingerprint: result.fingerprint }));
        } catch (err) {
          res.statusCode = 500;
          res.setHeader("content-type", "application/json");
          res.end(JSON.stringify({ ok: false, error: String(err) }));
        }
      });
    },
  };
}
