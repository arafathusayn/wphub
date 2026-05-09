import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { listPostSlugs, WPClient } from "@wpcrhub/wpcom-rest";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";
import { BLOG_ID } from "./src/lib/wp.config.ts";

/**
 * Build-time slug enumeration via the package's WPClient (Dependency Inversion
 * — config depends on the abstraction, not raw fetch). Vite supports an async
 * config factory; this is the canonical way to populate `pages` from a remote
 * source for content-driven routes.
 */
export default defineConfig(async () => {
  const client = new WPClient({ blogId: BLOG_ID });
  const slugs = await listPostSlugs(client);
  const pages = slugs.map((slug) => ({ path: `/p/${slug}` }));

  return {
    server: { port: 3000 },
    resolve: { tsconfigPaths: true },
    plugins: [
      tanstackStart({
        srcDirectory: "src",
        prerender: {
          enabled: true,
          // pages[] is the source of truth for dynamic routes; auto-discovery
          // covers static ones. No need to follow links inside rendered HTML.
          crawlLinks: false,
        },
        pages,
      }),
      viteReact(),
      nitro(),
    ],
  };
});
