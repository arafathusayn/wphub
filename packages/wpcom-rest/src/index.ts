/**
 * @wpcrhub/wpcom-rest — local-only workspace package.
 *
 * Surface (Phase 1):
 *   - WPClient + typed errors (transport)
 *   - Zod schemas + inferred types (Post, Page, Term, Media, User, Settings)
 *   - listPostSlugs / listPageSlugs / listPostLedgerEntries / listPageLedgerEntries
 *   - photon / srcset (image CDN helpers)
 *   - WPCache + prefetchAll + fingerprint (build-time content cache)
 *   - Ledger diff + redirect emitters (Cloudflare Pages, Vercel)
 *   - wpcomDev() Vite plugin (in-memory dev cache + /__wp/refresh)
 */

export { fingerprint, prefetchAll, WPCache } from "./cache.ts";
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
  WPReservedSlugError,
  WPSchemaError,
} from "./errors.ts";
export { type PhotonOpts, photon, srcset } from "./images.ts";
export {
  buildLedger,
  diffLedgers,
  emitCloudflareRedirects,
  emitVercelRedirects,
  type Ledger,
  type LedgerDiff,
  validateReserved,
} from "./redirects.ts";
export * from "./schemas/index.ts";
export {
  listPageLedgerEntries,
  listPageSlugs,
  listPostLedgerEntries,
  listPostSlugs,
} from "./slugs.ts";
export { wpcomDev } from "./vite-plugin.ts";
