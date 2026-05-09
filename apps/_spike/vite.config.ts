import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";

const BLOG_ID = 254412406; // wpcrhub.wordpress.com

/**
 * Build-time slug enumeration for content-driven routes.
 *
 * TanStack Start's `pages` config takes a synchronous array of `{ path }`,
 * so we wrap defineConfig in an async function and fetch the slug list from
 * WP.com here. Vite supports an async config factory; this is the canonical
 * way to populate `pages` from a remote source.
 */
async function listPostSlugs(): Promise<string[]> {
  const url =
    `https://public-api.wordpress.com/wp/v2/sites/${BLOG_ID}` +
    `/posts?_fields=slug&per_page=100&status=publish`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`WP.com /posts ${res.status}`);
  const posts = (await res.json()) as Array<{ slug: string }>;
  return posts.map((p) => p.slug);
}

export default defineConfig(async () => {
  const postSlugs = await listPostSlugs();
  const postPaths = postSlugs.map((slug) => ({ path: `/p/${slug}` }));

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
        pages: postPaths,
      }),
      viteReact(),
      nitro(),
    ],
  };
});
