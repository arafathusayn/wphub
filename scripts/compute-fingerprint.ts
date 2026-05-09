#!/usr/bin/env bun
/**
 * CI-only: print the WP content fingerprint for a blog_id to stdout.
 * Used by `_poll.reusable.yml` to detect content changes since last build.
 *
 * Usage: bun ./scripts/compute-fingerprint.ts <BLOG_ID>
 */
import { fingerprint, WPClient } from "@wpcrhub/wpcom-rest";

const blogIdArg = process.argv[2];
if (!blogIdArg || Number.isNaN(Number(blogIdArg))) {
  console.error("Usage: bun ./scripts/compute-fingerprint.ts <BLOG_ID>");
  process.exit(2);
}

const client = new WPClient({ blogId: Number(blogIdArg) });
const fp = await fingerprint(client);
process.stdout.write(fp);
