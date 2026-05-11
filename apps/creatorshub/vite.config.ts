import { readFileSync } from "node:fs";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { listPageSlugs, listPostSlugs, WPClient, wpcomDev } from "@wpcrhub/wpcom-rest";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";
import { BLOG_ID } from "./src/lib/wp.config.ts";

const EXPLICIT_ROUTE_SLUGS = new Set<string>([]); // add explicit-route slugs here

export default defineConfig(async () => {
  const client = new WPClient({ blogId: BLOG_ID });
  const reserved = new Set<string>(
    JSON.parse(readFileSync(new URL("./reserved-slugs.json", import.meta.url), "utf8")),
  );

  const [postSlugs, pageSlugs] = await Promise.all([listPostSlugs(client), listPageSlugs(client)]);

  const pagePaths = [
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
      tailwindcss(),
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
