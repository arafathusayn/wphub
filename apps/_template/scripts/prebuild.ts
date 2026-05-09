#!/usr/bin/env bun
/** Prebuild — see apps/site-1/scripts/prebuild.ts for the canonical doc-comment. */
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
const SITE_URL = process.env.SITE_URL ?? "https://__SITE_NAME__.example";

async function readPreviousLedger(): Promise<Ledger | null> {
  const dir = process.env.WPCRHUB_STATE_DIR;
  if (!dir) return null;
  try {
    return JSON.parse(readFileSync(join(dir, "ledger.json"), "utf8")) as Ledger;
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

  writeFileSync(
    join(PUBLIC, "_redirects"),
    emitCloudflareRedirects(diff, previousLedger, {
      postPathPrefix: "/blog/",
      pagePathPrefix: "/",
    }),
    "utf8",
  );

  writeFileSync(join(PUBLIC, "sitemap.xml"), renderSitemap(currentLedger, SITE_URL), "utf8");

  const stateOut = process.env.WPCRHUB_STATE_OUT;
  if (stateOut) writeFileSync(stateOut, JSON.stringify(currentLedger, null, 2), "utf8");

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
  return s.replace(/[<>&'"]/g, (c) =>
    c === "<" ? "&lt;" : c === ">" ? "&gt;" : c === "&" ? "&amp;" : c === "'" ? "&apos;" : "&quot;",
  );
}

await main().catch((err) => {
  if (err instanceof WPReservedSlugError) {
    console.error("[prebuild] FAIL — reserved-slug collisions:");
    for (const c of err.collisions) console.error(`  - id=${c.id} slug=${c.slug}`);
    process.exit(1);
  }
  console.error("[prebuild] FAIL —", err);
  process.exit(1);
});
