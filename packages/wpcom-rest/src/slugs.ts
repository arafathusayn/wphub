import type { z } from "zod";
import type { WPClient } from "./client.ts";
import { LedgerEntrySchema, SlugSchema } from "./schemas/index.ts";

/**
 * Slug enumeration helpers used by build-time route prerendering.
 *
 * These pair with TanStack Start's `pages: { path }[]` config (synchronous,
 * top-level) by being called from a `defineConfig(async () => ...)` factory.
 *
 * Phase-1 budget assumption: ≤ 100 entries per resource type per site.
 * Multi-page pagination via X-WP-Total* headers lands when a real site
 * approaches the budget.
 */

const SlugList = SlugSchema.array() as z.ZodType<{ slug: string }[]>;
const LedgerList = LedgerEntrySchema.array();

const POSTS_SLUG_PATH = "/posts?_fields=slug&per_page=100&status=publish";
const PAGES_SLUG_PATH = "/pages?_fields=slug&per_page=100&status=publish";

export async function listPostSlugs(client: WPClient): Promise<string[]> {
  const records = await client.get(POSTS_SLUG_PATH, SlugList);
  return records.map((r) => r.slug);
}

export async function listPageSlugs(client: WPClient): Promise<string[]> {
  const records = await client.get(PAGES_SLUG_PATH, SlugList);
  return records.map((r) => r.slug);
}

/**
 * Projection for the URL ledger — id + slug + status. Anonymous reads only
 * see `status=publish`; the ledger detects removals by comparing previous
 * ledger entries against the current `publish` set (anything previously
 * published but absent now is "removed").
 */
const POSTS_LEDGER_PATH = "/posts?_fields=id,slug,status&per_page=100&status=publish";
const PAGES_LEDGER_PATH = "/pages?_fields=id,slug,status&per_page=100&status=publish";

export async function listPostLedgerEntries(client: WPClient) {
  return client.get(POSTS_LEDGER_PATH, LedgerList);
}

export async function listPageLedgerEntries(client: WPClient) {
  return client.get(PAGES_LEDGER_PATH, LedgerList);
}
