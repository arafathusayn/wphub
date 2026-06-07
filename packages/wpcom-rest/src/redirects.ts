import { WPReservedSlugError } from "./errors.ts";
import type { WPLedgerEntry } from "./schemas/index.ts";

/**
 * URL ledger + redirects emitter.
 *
 * The ledger is a long-lived `{id, slug, status}` record per post and page,
 * stored on a `_poll/site-x` orphan branch. On each successful build we diff
 * the previous ledger against the current state (id-stable, slug-mutable)
 * to detect:
 *   - removed: was published, now unpublished/trashed → 301 to homepage
 *   - renamed: same id, different slug → 301 old → new
 *   - added: new published → just include in prerender list (no redirect)
 *
 * Ledger entries are monotonic: once a slug has shipped to production it
 * stays in the redirect list forever (so external inbound links keep
 * resolving). `removed` entries flip the status flag rather than deleting
 * from the file.
 */

export interface Ledger {
  /** ISO timestamp of the build that wrote this ledger. */
  lastBuiltAt: string;
  /** Build-time content fingerprint (sha256 hex). */
  fingerprint: string;
  posts: LedgerRecord[];
  pages: LedgerRecord[];
}

export interface LedgerRecord {
  id: number;
  slug: string;
  status: "publish" | "removed" | string;
}

export interface LedgerDiff {
  /** Newly-published entries (no redirect needed; just prerender). */
  added: LedgerRecord[];
  /** Same id, different slug — emit `/<old> → /<new>` 301. */
  renamed: { id: number; oldSlug: string; newSlug: string }[];
  /** Was published, now unpublished/trashed — emit `/<old> → /` 301. */
  removed: { id: number; oldSlug: string }[];
}

/**
 * Build the canonical Ledger from current prefetched ledger entries.
 * Sorted by id for deterministic file output.
 */
export function buildLedger(input: {
  posts: WPLedgerEntry[];
  pages: WPLedgerEntry[];
  fingerprint: string;
}): Ledger {
  return {
    lastBuiltAt: new Date().toISOString(),
    fingerprint: input.fingerprint,
    posts: input.posts
      .map((p) => ({ id: p.id, slug: p.slug, status: p.status }))
      .sort((a, b) => a.id - b.id),
    pages: input.pages
      .map((p) => ({ id: p.id, slug: p.slug, status: p.status }))
      .sort((a, b) => a.id - b.id),
  };
}

/**
 * Diff a previous ledger against the current state. The comparison is
 * by stable WP `id`, so an editor's slug rename is detected (same id,
 * different slug). The `posts` and `pages` lists are merged for the diff
 * (URL space is shared across the site).
 *
 * Both inputs may be empty/undefined (first-ever build).
 */
export function diffLedgers(prev: Ledger | null, current: Ledger): LedgerDiff {
  const prevById = byId([...(prev?.posts ?? []), ...(prev?.pages ?? [])]);
  const currById = byId([...current.posts, ...current.pages]);

  const added: LedgerRecord[] = [];
  const renamed: { id: number; oldSlug: string; newSlug: string }[] = [];
  const removed: { id: number; oldSlug: string }[] = [];

  for (const [id, curr] of currById) {
    const prior = prevById.get(id);
    if (!prior) {
      added.push(curr);
      continue;
    }
    if (prior.slug !== curr.slug && curr.status === "publish") {
      renamed.push({ id, oldSlug: prior.slug, newSlug: curr.slug });
    }
  }

  for (const [id, prior] of prevById) {
    const curr = currById.get(id);
    if (!curr || curr.status !== "publish") {
      // Was published, now gone or no longer published.
      if (prior.status === "publish") {
        removed.push({ id, oldSlug: prior.slug });
      }
    }
  }

  return { added, renamed, removed };
}

function byId(records: LedgerRecord[]): Map<number, LedgerRecord> {
  const m = new Map<number, LedgerRecord>();
  for (const r of records) m.set(r.id, r);
  return m;
}

/**
 * Reserved-slug guard. Throws `WPReservedSlugError` listing every collision
 * so the build fails loudly with an actionable message identifying which
 * WP entry to rename.
 *
 * Per PRD §F5: "fail-loud beats fail-silent here. Don't be tempted to
 * skip the page with a warning."
 */
export function validateReserved(
  entries: ReadonlyArray<{ id: number; slug: string }>,
  reserved: ReadonlyArray<string>,
): void {
  const reservedSet = new Set(reserved.map((s) => s.toLowerCase()));
  const collisions = entries.filter((e) => reservedSet.has(e.slug.toLowerCase()));
  if (collisions.length > 0) {
    throw new WPReservedSlugError(collisions);
  }
}

/**
 * Emit a Cloudflare Pages `_redirects` file body from a diff plus an
 * optional pinned root path (e.g. `/blog/<slug>` for posts vs `/<slug>`
 * for pages). Lines have the format: `<from> <to> <status>`.
 *
 * Removed entries 301 to `/` (homepage) per PRD §13 decision.
 */
export interface EmitOpts {
  /** Path-prefix per resource type. Default: posts under /blog/, pages at /. */
  postPathPrefix?: string;
  pagePathPrefix?: string;
}

export function emitCloudflareRedirects(
  diff: LedgerDiff,
  prevLedger: Ledger | null,
  opts: EmitOpts = {},
): string {
  const post = opts.postPathPrefix ?? "/blog/";
  const page = opts.pagePathPrefix ?? "/";
  const lines: string[] = [];
  lines.push("# Generated by @wpcrhub/wpcom-rest at build time. Do not edit by hand.");
  lines.push("# Manual rules can go below the marker.");

  const idsByType = postsAndPagesById(prevLedger);

  for (const r of diff.renamed) {
    const prefix = idsByType.get(r.id) === "post" ? post : page;
    lines.push(`${prefix}${r.oldSlug} ${prefix}${r.newSlug} 301`);
  }
  for (const r of diff.removed) {
    const prefix = idsByType.get(r.id) === "post" ? post : page;
    lines.push(`${prefix}${r.oldSlug} / 301`);
  }
  return `${lines.join("\n")}\n`;
}

interface VercelRewrite {
  source: string;
  destination: string;
  permanent: true;
}

/**
 * Emit Vercel `redirects` array entries. The shape is consumed via
 * `vercel.json` `redirects` or `next.config.js` (older Next routing).
 */
export function emitVercelRedirects(
  diff: LedgerDiff,
  prevLedger: Ledger | null,
  opts: EmitOpts = {},
): VercelRewrite[] {
  const post = opts.postPathPrefix ?? "/blog/";
  const page = opts.pagePathPrefix ?? "/";
  const out: VercelRewrite[] = [];
  const idsByType = postsAndPagesById(prevLedger);

  for (const r of diff.renamed) {
    const prefix = idsByType.get(r.id) === "post" ? post : page;
    out.push({
      source: `${prefix}${r.oldSlug}`,
      destination: `${prefix}${r.newSlug}`,
      permanent: true,
    });
  }
  for (const r of diff.removed) {
    const prefix = idsByType.get(r.id) === "post" ? post : page;
    out.push({
      source: `${prefix}${r.oldSlug}`,
      destination: "/",
      permanent: true,
    });
  }
  return out;
}

function postsAndPagesById(ledger: Ledger | null): Map<number, "post" | "page"> {
  const m = new Map<number, "post" | "page">();
  if (
    !ledger ||
    !Array.isArray((ledger as { posts?: unknown }).posts) ||
    !Array.isArray((ledger as { pages?: unknown }).pages)
  ) {
    return m;
  }
  for (const p of ledger.posts) m.set(p.id, "post");
  for (const p of ledger.pages) m.set(p.id, "page");
  return m;
}
