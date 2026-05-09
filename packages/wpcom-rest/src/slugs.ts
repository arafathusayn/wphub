import type { WPClient } from "./client.ts";
import type { WPSlug } from "./types.ts";

/**
 * Slug enumeration helpers used by build-time route prerendering.
 *
 * These pair with TanStack Start's `pages: { path }[]` config (synchronous,
 * top-level) by being called from a `defineConfig(async () => ...)` factory.
 *
 * Phase-0 budget assumption: ≤ 100 entries per resource type per site.
 * Phase 1 expands to multi-page pagination via X-WP-Total* headers.
 */

const POSTS_PATH = "/posts?_fields=slug&per_page=100&status=publish";
const PAGES_PATH = "/pages?_fields=slug&per_page=100&status=publish";

export async function listPostSlugs(client: WPClient): Promise<string[]> {
  const records = await client.get<WPSlug[]>(POSTS_PATH);
  return records.map((r) => r.slug);
}

export async function listPageSlugs(client: WPClient): Promise<string[]> {
  const records = await client.get<WPSlug[]>(PAGES_PATH);
  return records.map((r) => r.slug);
}
