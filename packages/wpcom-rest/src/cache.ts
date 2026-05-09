import type { WPClient } from "./client.ts";
import {
  MediaSchema,
  PageSchema,
  PostSchema,
  SettingsSchema,
  TermSchema,
  type WPLedgerEntry,
  type WPMedia,
  type WPPage,
  type WPPost,
  type WPSettings,
  type WPTerm,
} from "./schemas/index.ts";
import { listPageLedgerEntries, listPostLedgerEntries } from "./slugs.ts";

/**
 * Build-time content cache.
 *
 * Single shared `Map<string, unknown>` populated by one `prefetchAll()` call
 * at build/dev start. Route loaders read from this map (via the package or
 * directly via WPCache.get/getCollection) instead of issuing per-route
 * fetches. This collapses N×fetch into 1×fetch and makes builds deterministic
 * for the duration of a single process.
 */
export class WPCache {
  private readonly store = new Map<string, unknown>();

  set<T>(key: string, value: T): void {
    this.store.set(key, value);
  }

  get<T>(key: string): T | undefined {
    return this.store.get(key) as T | undefined;
  }

  has(key: string): boolean {
    return this.store.has(key);
  }

  clear(): void {
    this.store.clear();
  }

  /** Returns a snapshot of all keys (handy for diagnostics). */
  keys(): string[] {
    return [...this.store.keys()];
  }
}

const POSTS_FULL_PATH =
  "/posts?per_page=100&status=publish&_fields=id,slug,title,content,excerpt,modified,status,featured_media,categories,tags";
const PAGES_FULL_PATH =
  "/pages?per_page=100&status=publish&_fields=id,slug,title,content,excerpt,modified,status,featured_media,parent,menu_order";
const CATEGORIES_PATH = "/categories?per_page=100&_fields=id,slug,name,count";
const TAGS_PATH = "/tags?per_page=100&_fields=id,slug,name,count";
const MEDIA_PATH = "/media?per_page=100&_fields=id,slug,source_url,alt_text,modified,media_details";
const SETTINGS_PATH = "/settings";

const POSTS_FP_PATH = "/posts?per_page=100&_fields=id,modified,status&status=publish";
const PAGES_FP_PATH = "/pages?per_page=100&_fields=id,modified,status&status=publish";
const SETTINGS_FP_FIELDS = ["title", "description", "site_logo"] as const;

export interface PrefetchResult {
  posts: WPPost[];
  pages: WPPage[];
  categories: WPTerm[];
  tags: WPTerm[];
  media: WPMedia[];
  settings: WPSettings;
  postsLedger: WPLedgerEntry[];
  pagesLedger: WPLedgerEntry[];
  fingerprint: string;
}

export interface PrefetchOptions {
  client: WPClient;
  cache?: WPCache;
}

/**
 * One-shot bulk fetch of every WP entity an SSG site renders. Populates the
 * cache, indexed by both the request path and a friendly key (e.g.
 * `posts:by-slug:hello-world`).
 *
 * Phase-1 limit: a single page (≤ 100 items) per resource. Apps approaching
 * the budget revisit pagination here; the budget is intentionally aggressive
 * to surface scale issues early.
 */
export async function prefetchAll(opts: PrefetchOptions): Promise<PrefetchResult> {
  const { client, cache = new WPCache() } = opts;

  // /posts and /pages are reliably public; the rest (/media, /settings,
  // /categories, /tags) return 401 on WP.com sites in Coming Soon mode.
  // Tolerate per-endpoint failures so dev/prefetch still works there.
  const [posts, pages, categories, tags, media, settings, postsLedger, pagesLedger] =
    await Promise.all([
      client.get(POSTS_FULL_PATH, PostSchema.array()),
      client.get(PAGES_FULL_PATH, PageSchema.array()),
      tolerate("categories", () => client.get(CATEGORIES_PATH, TermSchema.array()), [] as WPTerm[]),
      tolerate("tags", () => client.get(TAGS_PATH, TermSchema.array()), [] as WPTerm[]),
      tolerate("media", () => client.get(MEDIA_PATH, MediaSchema.array()), [] as WPMedia[]),
      tolerate("settings", () => client.get(SETTINGS_PATH, SettingsSchema), {} as WPSettings),
      listPostLedgerEntries(client),
      listPageLedgerEntries(client),
    ]);

  cache.set("posts", posts);
  cache.set("pages", pages);
  cache.set("categories", categories);
  cache.set("tags", tags);
  cache.set("media", media);
  cache.set("settings", settings);
  for (const p of posts) cache.set(`post:slug:${p.slug}`, p);
  for (const p of pages) cache.set(`page:slug:${p.slug}`, p);
  for (const t of [...categories, ...tags]) cache.set(`term:slug:${t.slug}`, t);
  for (const m of media) cache.set(`media:id:${m.id}`, m);

  const fp = await fingerprintFromPrefetch({
    postsLedger,
    pagesLedger,
    categories,
    tags,
    media,
    settings,
  });
  cache.set("fingerprint", fp);

  return {
    posts,
    pages,
    categories,
    tags,
    media,
    settings,
    postsLedger,
    pagesLedger,
    fingerprint: fp,
  };
}

interface FingerprintInputs {
  postsLedger: WPLedgerEntry[];
  pagesLedger: WPLedgerEntry[];
  categories: WPTerm[];
  tags: WPTerm[];
  media: WPMedia[];
  settings: WPSettings;
}

async function fingerprintFromPrefetch(inputs: FingerprintInputs): Promise<string> {
  const lines: string[] = [];
  for (const p of stableSort(inputs.postsLedger, (x) => x.id)) {
    lines.push(
      `P ${p.id} ${p.slug} ${p.status} ${"modified" in p ? ((p as { modified?: string }).modified ?? "") : ""}`,
    );
  }
  for (const p of stableSort(inputs.pagesLedger, (x) => x.id)) {
    lines.push(
      `G ${p.id} ${p.slug} ${p.status} ${"modified" in p ? ((p as { modified?: string }).modified ?? "") : ""}`,
    );
  }
  for (const t of stableSort(inputs.categories, (x) => x.id)) {
    lines.push(`C ${t.id} ${t.slug} ${t.count ?? 0}`);
  }
  for (const t of stableSort(inputs.tags, (x) => x.id)) {
    lines.push(`T ${t.id} ${t.slug} ${t.count ?? 0}`);
  }
  for (const m of stableSort(inputs.media, (x) => x.id)) {
    lines.push(`M ${m.id} ${m.modified} ${m.source_url}`);
  }
  for (const f of SETTINGS_FP_FIELDS) {
    lines.push(`S ${f} ${(inputs.settings as Record<string, unknown>)[f] ?? ""}`);
  }
  return sha256(lines.join("\n"));
}

/**
 * Standalone fingerprint — used by the polling workflow which only needs the
 * hash, not the full content. Issues 2 light requests (posts + pages) and
 * hashes the result.
 *
 * Only `/posts` and `/pages` are reliably public-readable on WP.com (other
 * endpoints — /media, /settings, /categories, /tags — return 401 while a
 * site is in Coming Soon / Private mode). Trading detection of media-only
 * and taxonomy-only changes for the polling job staying anonymous.
 *
 * If a site is fully public and you want richer change detection, swap to
 * a richer fingerprint via a configurable variant.
 */
export async function fingerprint(client: WPClient): Promise<string> {
  type FpEntry = { id: number; modified?: string; status?: string };

  const [posts, pages] = await Promise.all([
    client.get<FpEntry[]>(POSTS_FP_PATH),
    client.get<FpEntry[]>(PAGES_FP_PATH),
  ]);

  const lines: string[] = [];
  for (const p of [...posts].sort((a, b) => a.id - b.id))
    lines.push(`P ${p.id} ${p.status ?? ""} ${p.modified ?? ""}`);
  for (const p of [...pages].sort((a, b) => a.id - b.id))
    lines.push(`G ${p.id} ${p.status ?? ""} ${p.modified ?? ""}`);

  return sha256(lines.join("\n"));
}

function stableSort<T>(arr: ReadonlyArray<T>, key: (x: T) => number): T[] {
  return [...arr].sort((a, b) => key(a) - key(b));
}

/**
 * Web Crypto SHA-256 — works in Bun, Node 20+, browsers, and Workers
 * without a `node:crypto` import (which Vite would otherwise flag as a
 * browser-externalised module even when it's only ever called server-side).
 */
async function sha256(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function tolerate<T>(label: string, fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    const status =
      err && typeof err === "object" && "status" in err ? (err as { status: number }).status : "?";
    console.warn(
      `[wpcom-rest] /${label} unavailable (HTTP ${status}); using empty fallback. ` +
        `Common cause: site in Coming Soon / Private mode (auth-gated REST endpoints).`,
    );
    return fallback;
  }
}
