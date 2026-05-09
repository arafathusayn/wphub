# 0001 — Phase 0 verifications

**Date:** 2026-05-09
**Status:** Accepted

The PRD §10 Phase-0 plan listed seven hard checks. Five fall to Phase 0.5 (Cloudflare Pages deploy + redirects + Photon CSP). Of the remaining three, all passed; one was decommissioned.

## Check #1 — Bun catalog (#23615) on 1.3.12

**Status:** Decommissioned for v1. No catalog references in use.

We switched all dependency installation to `bun add <pkg>@latest` per workspace, which writes exact-pinned versions directly into each workspace's `package.json`. The catalog block at the root is empty.

If a future need arises (e.g., sharing a `zod` version across the package and N apps in Phase 1+), revisit on the then-current Bun and verify dedup behavior at that time.

## Check #2 — TanStack Start SSG → pure-static

**Status:** Pass.

With `tanstackStart({ srcDirectory: 'src', prerender: { enabled: true, crawlLinks: false }, pages: [...] })` plus `@vitejs/plugin-react` and `nitro/vite`, `bun run build` emits `apps/_spike/.output/public/index.html` containing the WP-fetched post content baked in. Verified by reading the HTML and confirming the post title and Gutenberg-rendered article are present in the static markup.

The build also produces `.output/server/` (the Nitro server bundle, default `node-server` preset). For Cloudflare Pages we deploy `.output/public/` only — the server bundle is unused. Setting `preset: 'static'` to suppress the server bundle entirely is a v1.5 cleanup, not a v1 requirement.

## Check #3 — `bun run --parallel --filter '*' dev` for long-running watchers

**Status:** Pass.

From the repo root, `bun run --parallel --filter '*' dev` starts both the package's `tsc --noEmit --watch` and the spike's `vite dev` concurrently with Foreman-prefixed output:

```
@wpcrhub/wpcom-rest:dev | 5:36:14 PM - Starting compilation in watch mode...
@wpcrhub/wpcom-rest:dev | 5:36:15 PM - Found 0 errors. Watching for file changes.
@wpcrhub/_spike:dev     |   VITE v8.0.11  ready in 989 ms
@wpcrhub/_spike:dev     |   ➜  Local:   http://localhost:3000/
```

`http://localhost:3000/` returns `HTTP/1.1 200` with the WP-fetched content. No fallback `Bun.spawn`-based `dev-all.ts` script needed.

## Check #5 — TanStack Start async path enumeration

**Status:** Pass, with API correction.

The PRD assumed `prerender.paths: async () => string[]` at the route level. The actual API is different:

- `tanstackStart({ pages: { path: string; ... }[] })` — top-level, **synchronous** array.
- No `prerender.paths` field. There's a top-level `prerender` config (enabled, crawlLinks, concurrency, retry, filter, etc.) and a per-page `prerender` override inside each `pages` entry.

The way to enumerate at build time is to wrap `defineConfig` in an async factory. Vite supports this directly:

```ts
export default defineConfig(async () => {
  const slugs = await listPostSlugs();
  return {
    plugins: [
      tanstackStart({
        srcDirectory: "src",
        prerender: { enabled: true, crawlLinks: false },
        pages: slugs.map((slug) => ({ path: `/p/${slug}` })),
      }),
      viteReact(),
      nitro(),
    ],
  };
});
```

Verified end-to-end: the spike's `/p/$slug` route produced one HTML file per WP post slug fetched at build time:

```
apps/_spike/.output/public/index.html
apps/_spike/.output/public/p/hello-world/index.html
apps/_spike/.output/public/p/5-things-to-ask-before-signing-up-to-a-co-working-space/index.html
apps/_spike/.output/public/p/member-spotlight-mira-ade-design-studio-in-residence/index.html
```

Each per-slug HTML contains only that slug's content. No fallback prebuild script needed.

`crawlLinks: false` is the right default once `pages` is the source of truth — leaving `crawlLinks: true` follows links in rendered HTML and produces spurious 404s on unrouted hrefs (e.g., a post body that links to `/contact/` when `/contact` doesn't exist yet in this app).

## Implications for Phase 1

- Reserved-slug guard runs in the `defineConfig` async factory, **before** building `pages`. A collision throws and the build fails loudly (per PRD §F5).
- `listPostSlugs` and `listPageSlugs` go in `packages/wpcom-rest/src/cache.ts` (or a sibling), reused across apps.
- Site-level catch-alls (`$pageSlug.tsx`, `blog/$slug.tsx`) populate from these helpers in their parent app's `vite.config.ts`.
- Top-level `prerender.crawlLinks` stays `false` per app — we own the path list.
