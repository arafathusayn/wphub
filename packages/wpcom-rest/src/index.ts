/**
 * @wpcrhub/wpcom-rest — local-only workspace package.
 *
 * Surface (Phase 0):
 *   - WPClient + typed errors (transport)
 *   - WPPost / WPSlug / WPRendered (entity types)
 *   - listPostSlugs / listPageSlugs (build-time enumeration)
 *   - photon / srcset (image CDN helpers)
 *
 * Coming in Phase 1 per PRD §F1: Zod schemas, WPCache + prefetchAll,
 * redirects/ledger, Vite dev plugin.
 */

export {
  type Fetcher,
  WPClient,
  type WPClientOptions,
} from "./client.ts";
export {
  WPError,
  WPHttpError,
  WPNetworkError,
  WPNotFoundError,
  WPRateLimitError,
} from "./errors.ts";
export { type PhotonOpts, photon, srcset } from "./images.ts";
export { listPageSlugs, listPostSlugs } from "./slugs.ts";
export type { WPPost, WPRendered, WPSlug } from "./types.ts";
