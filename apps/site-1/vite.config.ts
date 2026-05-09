import { readFileSync } from "node:fs";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { listPageSlugs, listPostSlugs, WPClient, wpcomDev } from "@wpcrhub/wpcom-rest";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";
import { BLOG_ID } from "./src/lib/wp.config.ts";

/**
 * Build-time slug enumeration via the package's WPClient. Vite supports an
 * async config factory — this is how `pages` is populated from a remote
 * source for content-driven routes.
 *
 * Reserved-slug filtering happens here too (the prebuild script throws on
 * reserved-slug *publication*; here we just exclude them from the prerender
 * list so static framework paths like /sitemap.xml don't double-render).
 */
/**
 * Slugs that have an explicit React route file under src/routes/. These are
 * filtered from the catch-all $pageSlug enumeration so we don't double-render
 * (the explicit route wins at runtime; double-prerender would be a build
 * conflict).
 */
const EXPLICIT_ROUTE_SLUGS = new Set(["about", "contact"]);

export default defineConfig(async () => {
  const client = new WPClient({ blogId: BLOG_ID });
  const reserved = new Set<string>(
    JSON.parse(readFileSync(new URL("./reserved-slugs.json", import.meta.url), "utf8")),
  );

  const [postSlugs, pageSlugs] = await Promise.all([listPostSlugs(client), listPageSlugs(client)]);

  const pagePaths = [
    // Static-but-not-auto-discovered (sibling of a dynamic route).
    { path: "/blog" },
    ...postSlugs.map((slug) => ({ path: `/blog/${slug}` })),
    ...pageSlugs
      .filter((slug) => {
        const s = slug.toLowerCase();
        return !reserved.has(s) && !EXPLICIT_ROUTE_SLUGS.has(s);
      })
      .map((slug) => ({ path: `/${slug}` })),
  ];

  return {
    server: { port: 3000 },
    resolve: { tsconfigPaths: true },
    plugins: [
      wpcomDev({ blogId: BLOG_ID }),
      tanstackStart({
        srcDirectory: "src",
        prerender: { enabled: true, crawlLinks: false },
        pages: pagePaths,
      }),
      viteReact(),
      nitro(),
    ],
  };
});
