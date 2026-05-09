#!/usr/bin/env bun
/**
 * Prebuild: emit `public/_redirects`, `public/sitemap.xml`, and validate
 * reserved-slug collisions before Vite/TanStack Start runs.
 *
 * Read previous ledger from `WPCRHUB_STATE_DIR` (the CI build job clones
 * the `_poll/site-1` orphan branch into a tmpdir and points this at it).
 * If unset (local dev) we treat the previous ledger as empty — the diff
 * is "everything is new" → no redirects emitted, sitemap built fresh.
 *
 * Reserved-slug failure is fail-loud per PRD §F5: the build aborts with
 * a clear list of offending (id, slug) pairs.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  buildLedger,
  diffLedgers,
  emitCloudflareRedirects,
  type Ledger,
  listPageLedgerEntries,
  listPostLedgerEntries,
  validateReserved,
  WPClient,
  WPReservedSlugError,
} from "@wpcrhub/wpcom-rest";
import { BLOG_ID } from "../src/lib/wp.config.ts";

const APP_ROOT = resolve(import.meta.dir, "..");
const PUBLIC = join(APP_ROOT, "public");
const RESERVED_PATH = join(APP_ROOT, "reserved-slugs.json");
const SITE_URL = process.env.SITE_URL ?? "https://wpcrhub.example";

async function readPreviousLedger(): Promise<Ledger | null> {
  const dir = process.env.WPCRHUB_STATE_DIR;
  if (!dir) return null;
  try {
    const raw = readFileSync(join(dir, "ledger.json"), "utf8");
    return JSON.parse(raw) as Ledger;
  } catch {
    return null;
  }
}

async function main() {
  const reserved = JSON.parse(readFileSync(RESERVED_PATH, "utf8")) as string[];
  const client = new WPClient({ blogId: BLOG_ID });

  const [posts, pages] = await Promise.all([
    listPostLedgerEntries(client),
    listPageLedgerEntries(client),
  ]);

  // Fail loud on reserved-slug collisions before anything else.
  validateReserved(
    [...posts, ...pages].filter((e) => e.status === "publish"),
    reserved,
  );

  const currentLedger = buildLedger({
    posts,
    pages,
    fingerprint: process.env.WPCRHUB_FINGERPRINT ?? "",
  });
  const previousLedger = await readPreviousLedger();
  const diff = diffLedgers(previousLedger, currentLedger);

  // Emit _redirects
  const redirectsBody = emitCloudflareRedirects(diff, previousLedger, {
    postPathPrefix: "/blog/",
    pagePathPrefix: "/",
  });
  writeFileSync(join(PUBLIC, "_redirects"), redirectsBody, "utf8");

  // Emit sitemap.xml
  const sitemap = renderSitemap(currentLedger, SITE_URL);
  writeFileSync(join(PUBLIC, "sitemap.xml"), sitemap, "utf8");

  // Persist current ledger for the build workflow's post-deploy commit step.
  // Path resolved from STATE_DIR if set; else dropped at .output/ledger.json
  // (CI uploads it as a workflow artifact for the next step to pick up).
  const stateOut = process.env.WPCRHUB_STATE_OUT;
  if (stateOut) {
    writeFileSync(stateOut, JSON.stringify(currentLedger, null, 2), "utf8");
  }

  console.log(
    `[prebuild] ${currentLedger.posts.length} posts, ${currentLedger.pages.length} pages, ` +
      `${diff.added.length} added, ${diff.renamed.length} renamed, ${diff.removed.length} removed`,
  );
}

function renderSitemap(ledger: Ledger, base: string): string {
  const urls: string[] = [`<url><loc>${base}/</loc></url>`];
  for (const p of ledger.pages) {
    if (p.status === "publish") urls.push(`<url><loc>${base}/${escapeXml(p.slug)}</loc></url>`);
  }
  for (const p of ledger.posts) {
    if (p.status === "publish")
      urls.push(`<url><loc>${base}/blog/${escapeXml(p.slug)}</loc></url>`);
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
}

function escapeXml(s: string): string {
  return s.replace(/[<>&'"]/g, (c) => {
    switch (c) {
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case "&":
        return "&amp;";
      case "'":
        return "&apos;";
      case '"':
        return "&quot;";
      default:
        return c;
    }
  });
}

await main().catch((err) => {
  if (err instanceof WPReservedSlugError) {
    console.error(`[prebuild] FAIL — reserved-slug collisions:`);
    for (const c of err.collisions) {
      console.error(`  - id=${c.id} slug=${c.slug}`);
    }
    console.error(`[prebuild] Rename in WP-admin and re-trigger the build.`);
    process.exit(1);
  }
  console.error("[prebuild] FAIL —", err);
  process.exit(1);
});
