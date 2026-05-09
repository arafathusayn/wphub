# PRD — Bun Monorepo: WP.com Local Package + Multi-Site TanStack Start SSG

**Status:** Draft v2.0 — post-grill scope reduction
**Date:** 2 May 2026
**Owner:** _platform / web foundation_
**Supersedes:** v1.2 (Bun monorepo + Astro + npm-publishable typed library)

---

## 0. What changed since v1.2

The v1.2 PRD optimized for a publishable, runtime-validated, drift-detected, cross-runtime, OAuth-aware library. A stress-test of the underlying goals revealed the actual deliverable is much narrower: **N marketing landing pages, baked from N independent WP.com sites, that build fast and stay in sync with editor changes.** No npm consumers, no edge runtime, no auth at build time, no Gutenberg block parser, no codegen pipeline.

Removed wholesale:
- Pipeline C codegen (OPTIONS + sampling) and the drift-detection CI job.
- Auth module — OAuth2, app-password, token-kind variants.
- `peerDependencies` on Zod, bundle-size NFR, ESM exports map by surface, cross-runtime support matrix.
- Changesets, `bun publish`, `release.yml`, `workspace:*` rewriting concerns.
- `./wp-v2`, `./rest-v1`, `./wpcom`, `./auth` package subpaths — collapsed to one entry.
- Astro (replaced by mandatory TanStack Start).

Added wholesale:
- Polling cron + content-fingerprint diff per app.
- URL ledger with redirects (rename, unpublish, reserved-slug).
- Photon image hotlinking helpers + an HTML rewriter for `dangerouslySetInnerHTML` content.
- Dev-mode in-memory prefetch via a Vite plugin.

Net effect: ~60% of v1.2 prose is dead weight. Phase plan compresses from ~8 weeks to ~3.

---

## 1. Summary

A **Bun 1.3.12 monorepo** containing:
- `packages/wpcom-rest` — a **local-only** workspace package (never published to npm). Public reads only. Hand-written Zod schemas for the six WP-core entities; typed `wpFetch`; pagination + retry; Photon image helpers; redirects/ledger module; Vite dev plugin.
- `apps/site-{a,b,c,…}` — **TanStack Start** applications, each consuming the package via `workspace:*`. Each app builds to **pure-static HTML** (no server runtime) and deploys independently to a CDN.

Each app pulls content at build from **its own** WordPress.com site. Routing is **content-driven**: pages and posts are enumerated at build via `_fields=slug` queries; route loaders fetch full content by slug from a one-shot in-memory cache populated at build start.

A **per-app polling workflow** runs every 5 minutes, hashes a content fingerprint across posts/pages/terms/media/settings, and dispatches a build only on diff. Editor → live in ≤ 5 min p95, no WP-side infrastructure required.

---

## 2. Goals & Non-Goals

### Goals

- **G1.** `bun install` from a clean clone in **< 15 s cold, < 5 s warm**.
- **G2.** Per-site CI build in **< 25 s**. Full monorepo build (≥ 3 sites in parallel) in **< 90 s**.
- **G3.** Dev page reload **< 100 ms** after dev-server boot (in-memory cache; live fetch only on first boot or explicit refresh).
- **G4.** Editor publishes in WP → site live in **≤ 5 min p95**.
- **G5.** Adding a new landing page = copy `apps/_template`, add a poll-caller workflow, set `WPCOM_BLOG_ID`. **5 minutes literal.**
- **G6.** Library changes never break a site silently — every PR builds every site against the proposed package.
- **G7.** Sites are deployable independently. Site A ships without rebuilding Site B.
- **G8.** A reserved-slug collision **fails the build loudly**; a rename emits a 301; an unpublish emits a 301 to homepage.

### Non-Goals (v1)

- Publishing the package to npm. Local workspace only.
- Auth in the build path. Anonymous public reads only.
- Gutenberg block-tree React rendering. Use `dangerouslySetInnerHTML` against `post.content.rendered`.
- Cross-runtime support (Workers, Edge, browsers). Build runs on Bun in CI; consumers are TanStack Start apps; that's it.
- Webhook-driven instant publishing. Polling cron is sufficient at a 5-min interval.
- Drift detection / OPTIONS introspection / codegen. Schemas are hand-written against `wp-types` references and the WP REST API handbook.
- Image copy-to-own-CDN. Hotlink Photon.
- Custom post types, ACF fields, meta-box content. All N sites are schema-homogeneous (vanilla post + page + term + media + user).
- Multi-tenant content hub. Each site has its own dedicated WP.com origin.
- Preview deploys for drafts. Editors preview inside wp-admin.
- A package-level test fixture suite. Build a recorded fixture set if/when test debt hurts.

---

## 3. Constraints & Assumptions

- **Bun:** pinned exactly to **1.3.12** in `packageManager` and CI. Catalog usage gated on Phase-0 verification of issue #23615; fallback to exact pins in every workspace if the bug persists.
- **TanStack Start:** latest stable, configured for **pure-static** output. Phase 0 must verify `dist/` contains zero server-runtime files for at least one CDN target (Cloudflare Pages and Vercel static).
- **WordPress.com sites:** N independent sites, one per app. Plan: any (free is fine — no plugins required for the polling-cron model). All sites schema-homogeneous: posts, pages, categories, tags, media, users, settings — **no custom post types, no ACF**.
- **Per-site content budget (v1):** ≤ 50 posts, ≤ 20 pages, ≤ 100 media items. Above this, build-time fetch volume needs revisiting (still works to ~200 of each before architecture changes).
- **Workspaces glob:** `["packages/*", "apps/*", "!apps/_template"]`.
- **Lockfile:** single `bun.lock` (text format) at repo root. Nested lockfiles fail CI.
- **Distribution:** package is consumed at build time only, by Bun, on Linux CI. Source ships as TS; consumers import from `src/` via TS path mapping in dev and from `dist/` (built by `bun build`) in CI.
- **Auth:** none in the build path. The package's only network client is `wpFetch`, which never sets `Authorization`.
- **Deploy targets:** Cloudflare Pages (preferred) or Vercel static, per site. Each app emits a `_redirects` file (Pages) and/or a `vercel.json` redirects array (Vercel) from the URL ledger.

---

## 4. Repository Layout

```
.
├── package.json                  # root: workspaces, scripts, devDeps, optional catalog
├── bun.lock                      # the only lockfile in the repo
├── bunfig.toml                   # registry, frozen-lockfile policy, isolated linker
├── tsconfig.base.json            # shared compiler settings
├── biome.json                    # lint + format
├── .github/
│  └── workflows/
│     ├── _poll.reusable.yml      # workflow_call; the polling logic, used by every site
│     ├── poll-site-a.yml         # caller; cron + inputs
│     ├── poll-site-b.yml
│     ├── poll-site-c.yml
│     ├── build-site-a.yml        # dispatched by polling on diff
│     ├── build-site-b.yml
│     ├── build-site-c.yml
│     └── ci.yml                  # PR checks: install, lint, typecheck, build all
├── packages/
│  └── wpcom-rest/
│     ├── package.json
│     ├── tsconfig.json
│     ├── src/
│     │  ├── client.ts            # wpFetch, paginate, retry/backoff
│     │  ├── schemas/             # post, page, term, media, user, settings + index
│     │  ├── images.ts            # photon(), srcset(), rewriteHtmlImages()
│     │  ├── cache.ts             # WPCache: prefetchAll, fingerprint, in-memory map
│     │  ├── redirects.ts         # ledger diff, _redirects emitter, vercel.json emitter
│     │  ├── vite-plugin.ts       # wpcomDev() — boot prefetch + /__wp/refresh endpoint
│     │  ├── errors.ts            # typed WPError classes
│     │  └── index.ts
│     └── tests/
└── apps/
   ├── _template/                 # excluded from workspaces glob; scaffold source
   ├── site-a/
   │  ├── package.json
   │  ├── vite.config.ts          # plugins: tanstackStart() + wpcomDev({ blogId })
   │  ├── tsconfig.json
   │  ├── reserved-slugs.json     # editor-facing reserved words list
   │  ├── src/
   │  │  ├── routes/              # explicit routes for the site spine + content-driven catch-alls
   │  │  │  ├── __root.tsx
   │  │  │  ├── index.tsx
   │  │  │  ├── about.tsx         # specific route, fetches WP page by slug "about"
   │  │  │  ├── $pageSlug.tsx     # catch-all for content-driven pages
   │  │  │  └── blog/
   │  │  │     ├── index.tsx
   │  │  │     └── $slug.tsx      # catch-all for posts
   │  │  ├── lib/
   │  │  │  └── wp.ts             # thin shim wiring @org/wpcom-rest to this site's blogId
   │  │  ├── components/
   │  │  └── styles/
   │  └── public/
   ├── site-b/
   └── site-c/
```

---

## 5. Functional Requirements

### F1. The package — `@org/wpcom-rest`

**F1.1 `wpFetch<T>(schema, path, opts?) → Promise<{ data: T; total?: number; totalPages?: number }>`**
- Anonymous GETs against `https://public-api.wordpress.com/wp/v2/sites/{blogId}{path}`.
- Reads from `WPCache` first; falls through to live fetch only if not cached.
- Validates the response against the supplied Zod schema. Validation errors throw a typed `WPSchemaError`.
- Retries: exponential backoff on 429/5xx, max 3 attempts, jittered.

**F1.2 Pagination helpers.** `paginate(schema, basePath, opts?)` consumes `X-WP-Total*` headers and returns the full collection.

**F1.3 Schemas (hand-written, exported from `schemas/`):**
- `Post`, `Page`, `Term` (categories/tags share one), `Media`, `User`, `Settings`. Each Zod schema is permissive about unknown fields (extra fields don't fail validation) so additive WP changes don't break builds.

**F1.4 Image helpers (`images.ts`):**
- `photon(sourceUrl, opts)` rewrites a `wp-content/uploads/...` URL to the equivalent `i0.wp.com/...` URL with optional `w/h/q/fit/format` query params.
- `srcset(sourceUrl, widths?, q?)` emits an `srcset` string for responsive images.
- `rewriteHtmlImages(html)` parses an HTML fragment (the `post.content.rendered` payload) and rewrites every embedded `<img src="…wp-content/uploads/…">` to its Photon equivalent. Used at build before `dangerouslySetInnerHTML`.

**F1.5 Cache (`cache.ts`):**
- `WPCache` is a module-scoped `Map<string, unknown>`.
- `prefetchAll({ blogId })` issues the bulk fetches (posts, pages, terms, media, settings) and populates the map. Returns a `fingerprint: string` (sha256 of the selected metadata fields, see §F4 below).
- One singleton per process. Used by both build (one prefetch at start, then read-only) and dev (one prefetch on dev-server boot, refreshable).

**F1.6 Vite plugin (`vite-plugin.ts`):**
- `wpcomDev({ blogId })` hooks `configureServer`:
  - Runs `prefetchAll` once on dev-server boot.
  - Exposes a `/__wp/refresh` POST endpoint that re-runs `prefetchAll` and broadcasts a Vite HMR `wp-content-updated` event so open tabs re-render.
- In production mode, the plugin is a no-op; build-time prefetch is invoked from the Vinxi/Nitro `prerender` lifecycle (see F2.2).

**F1.7 Redirects + URL ledger (`redirects.ts`):**
- `Ledger` shape: `{ pages: { id, slug, status }[]; posts: { id, slug, status }[]; fingerprint: string; lastBuiltAt: string }`.
- `diffLedgers(prev, current)` returns `{ added, removed, renamed }`.
- `emitCloudflareRedirects(diff, opts)` writes a `_redirects` file with `301` mappings: `removed` → `/`, `renamed` `/old` → `/new`.
- `emitVercelRedirects(diff, opts)` produces the equivalent `vercel.json` redirects array.
- `validateReserved(slugs, reservedList)` throws `WPReservedSlugError` listing every offending `(id, slug)` pair. Build wraps and prints a clear failure message naming each so the editor knows what to rename.

### F2. App build behaviour

**F2.1 Route enumeration (content-driven).** Each catch-all route file exports a TanStack Start `prerender` hook that returns the slug list for that route's content type:

```tsx
// apps/site-a/src/routes/$pageSlug.tsx
export const Route = createFileRoute('/$pageSlug')({
  prerender: { paths: async () => listPageSlugs(BLOG_ID, RESERVED) },
  loader: ({ params }) => getPageBySlug(params.pageSlug),
  component: PageView,
});
```

Slug enumeration calls `wpFetch` with `_fields=slug,id,status&per_page=100`. Reserved slugs are filtered out **after** validation throws on collision (so the build still fails loudly; the filtering is for the prerender list only).

**F2.2 Build-time prefetch.** A small Vinxi/Nitro plugin (`packages/wpcom-rest/src/build-plugin.ts`) runs `prefetchAll({ blogId })` once at the start of TanStack Start's prerender pass. Loaders read from the cache singleton; no second fetch ever happens during build.

**F2.3 Output target.** `dist/` is pure-static: HTML per route, hashed JS/CSS bundles, image references hotlinked to Photon. Phase 0 verifies zero server-runtime files for both Cloudflare Pages and Vercel static deploys.

**F2.4 `_redirects` emission.** After prerendering, the build:
1. Reads the previous ledger from a state-branch checkout (passed in via the build workflow).
2. Diffs against the current state.
3. Writes `dist/_redirects` (or `vercel.json`) with the 301 entries.
4. On successful deploy, the build workflow commits the new ledger to the state branch.

**F2.5 Dangerously-set HTML.** Route components render `post.content.rendered` via `dangerouslySetInnerHTML`. The `rewriteHtmlImages` helper is applied **at build time, server-side** before render so visitors never receive un-rewritten URLs.

### F3. Polling workflow

**F3.1 Reusable workflow `_poll.reusable.yml`** accepts inputs: `blog_id`, `build_workflow`, `state_branch`. Steps:
1. Compute current fingerprint via 6 GETs (posts, pages, categories, tags, media, settings — selected `_fields` only).
2. Read the last-built fingerprint from the state branch (`git fetch origin <state_branch> && cat ledger.json`).
3. If different: `gh workflow run <build_workflow>`.
4. Polling job does **not** write the ledger — only the build job does, and only on success.

**F3.2 Per-site caller workflows** (`poll-site-a.yml`, etc.) are ~10 lines each: cron `*/5 * * * *`, `workflow_dispatch`, `uses: ./.github/workflows/_poll.reusable.yml`, inputs.

**F3.3 Stagger schedules.** Different sites use different cron offsets (`*/5 * * * *`, `1-59/5 * * * *`, `2-59/5 * * * *`) to spread CI minute usage across the hour.

### F4. Content fingerprint

```
fingerprint = sha256(
  GET /wp/v2/sites/{id}/posts?per_page=100&_fields=id,modified,status   ‖
  GET /wp/v2/sites/{id}/pages?per_page=100&_fields=id,modified,status   ‖
  GET /wp/v2/sites/{id}/categories?per_page=100&_fields=id,name,slug,count ‖
  GET /wp/v2/sites/{id}/tags?per_page=100&_fields=id,name,slug,count    ‖
  GET /wp/v2/sites/{id}/media?per_page=100&_fields=id,modified,source_url ‖
  GET /wp/v2/sites/{id}/settings  // title, description, site_logo
)
```

Catches: publish/unpublish (status flips), term renames + count changes, media replacements, site title/description edits, slug changes (via id↔slug ledger diff).

### F5. URL ledger lifecycle

- **State storage:** `_poll/site-{n}` long-lived branch per site, holding `ledger.json` only.
- **Reserved-slug list:** `apps/site-{n}/reserved-slugs.json`, hand-curated. Default contents: `["api","_app","_data","static","assets","sitemap","robots","feed","404","500"]`.
- **Reserved collision policy:** **fail the build loudly.** Polling workflow reports failure in its run history; editor renames in WP; next 5-min poll passes.
- **Removed page policy:** 301 → `/` (homepage).
- **Renamed page policy:** 301 old → new.
- **Ledger is monotonic:** removed entries stay in the redirect list forever (so old links keep redirecting).

---

## 6. Tooling Choices

| Concern | Choice | Why |
|---|---|---|
| Toolchain | **Bun 1.3.12** | Single binary, pinned exactly. |
| SSG framework | **TanStack Start** | Hard requirement. Verified pure-static output. |
| Monorepo orchestration | **Native `bun --filter`** | No extra dependency. |
| Linter/formatter | **Biome** | Single binary, monorepo-friendly. |
| Image CDN | **Photon (`i0.wp.com`)** | Free, global, AVIF/WebP, transforms via URL params. |
| Polling state storage | **Long-lived `_poll/site-x` git branch** | Free, auditable, survives cache eviction. |
| Catalog | **Bun catalog** for `typescript`, `zod` (peer-of-package, used by hand-written schemas) — fallback to exact pins per workspace if #23615 persists. | Phase 0 decides. |
| CI | **GitHub Actions** | Cron, matrix, `workflow_call`, free-tier minutes ample at 5-min poll cadence. |
| Deploy | **Cloudflare Pages** (preferred) or **Vercel static** | Per-site choice; both consume the static `dist/`. |

### Choices explicitly rejected

- **Astro.** Hard constraint flipped to TanStack Start.
- **Pipeline C codegen.** Hand-written schemas suffice for ≤ 6 entities, all schema-homogeneous.
- **Turborepo / Nx.** Re-evaluate only if `bun --filter` total-build time exceeds 5 min. Current target is < 90s.
- **Webhook-based rebuild.** Polling cron is sufficient and works on free WP.com.
- **Block-tree React rendering.** `dangerouslySetInnerHTML` is fine for v1.
- **Disk dev cache.** In-memory only; reload via `/__wp/refresh`.
- **OAuth / app-passwords / token kinds.** No auth in build path.

---

## 7. Workflows

### Clean clone

```bash
bun install                       # < 15s cold
bun run build                     # < 90s for 3 sites
```

### Day-to-day dev (single site)

```bash
bun run --filter './apps/site-a' dev
# TanStack Start dev server boots, prefetches WP.com once (~3s), HMR sub-second.
# To pull fresh content: curl -X POST http://localhost:3000/__wp/refresh
```

### Day-to-day dev (all sites + library watcher)

```bash
bun run --parallel --filter '*' dev
# Phase 0 verifies this works for long-running watchers via Bun's --parallel semantics.
```

### Adding a site

```bash
cp -R apps/_template apps/site-d
sed -i '' 's/__SITE_NAME__/site-d/g' apps/site-d/package.json apps/site-d/vite.config.ts
cp .github/workflows/poll-site-a.yml .github/workflows/poll-site-d.yml
sed -i '' 's/site-a/site-d/g; s/BLOG_ID_A/BLOG_ID_D/g' .github/workflows/poll-site-d.yml
git checkout --orphan _poll/site-d && git rm -rf . && echo '{}' > ledger.json && git add ledger.json && git commit -m "init ledger" && git push -u origin _poll/site-d && git checkout main
bun install
```

Five minutes literal, and that's the whole onboarding.

### Library change loop

Any PR touching `packages/wpcom-rest/`:
1. CI runs `lint`, `typecheck`, `test` for the package.
2. CI matrix builds **every** app against the changed package (`build-site-a`, `build-site-b`, `build-site-c`). A break in any site fails the PR.

---

## 8. CI/CD

### `ci.yml` (PR checks)

Jobs (parallel where independent):
- `install` — Bun 1.3.12, frozen lockfile, cache `node_modules` keyed on `bun.lock` hash.
- `lint` — Biome.
- `typecheck` — `bun run --filter '*' typecheck`.
- `test-package` — Bun test runner against `packages/wpcom-rest/`.
- `build-package` — `bun run --filter '@org/wpcom-rest' build`; uploads `dist/` artifact.
- `build-app` (matrix over `apps/*`) — depends on `build-package`; downloads artifact; runs `bun run --filter './apps/<site>' build`. **A break in one site fails the PR.**
- `bun-validator` — guards: single `bun.lock`, no nested lockfiles, isolated install verified.

### `_poll.reusable.yml` and per-site callers

Per §F3. State branch reads/writes via `gh` CLI on the build job; polling job is read-only against the branch.

### `build-site-x.yml`

Per §F2. Inputs: `commit-fingerprint` (the new fingerprint to write on success). Steps:
1. `bun install --frozen-lockfile`.
2. `bun run --filter '@org/wpcom-rest' build`.
3. `bun run --filter './apps/site-x' build`.
4. Deploy `apps/site-x/dist/` to the site's CDN (Cloudflare Pages or Vercel via their action).
5. **On success**, push the new `ledger.json` to `_poll/site-x`.

### Deployment surfaces

- **Cloudflare Pages**: each site is a Pages project pointed at this repo, with build command `bun install --frozen-lockfile && bun run --filter './apps/<site>' build` and output `apps/<site>/dist`. `_redirects` honored natively.
- **Vercel static**: `vercel.json` per site declaring `outputDirectory` and the redirects array. Same build command.

Sites can mix providers; the package emits both redirect formats.

---

## 9. Risks & Mitigations

| Risk | Impact | Likelihood | Mitigation |
|---|---|---|---|
| `bun --parallel --filter '*' dev` doesn't actually start long-running watchers concurrently | Medium | Medium | Phase 0 verifies. Fallback: `Bun.spawn`-based `scripts/dev-all.ts`. |
| TanStack Start's `prerender` hook can't take an async slug list | Medium | Low | Phase 0 verifies. Fallback: prebuild script writes `slugs.generated.ts`, the route imports it. |
| Bun catalog + isolated install bug (#23615) still present in 1.3.12 | Medium | Medium | Phase 0 verifies. Fallback: exact pins everywhere; one-day refactor. |
| Photon outage breaks every image on every site | Medium | Very Low | Same risk as anyone else hotlinking WP. Acceptable for marketing pages. |
| Build hits WP.com rate limit on first build of a fresh site | Low | Low | ≤ 6 requests at < 100ms apart is well below the anonymous limit. |
| Editor publishes a reserved slug; build fails; editor doesn't notice | Medium | Medium | Polling workflow surfaces failure; optionally add a Worker that posts to Slack on failure. |
| Slug rename loses inbound link traffic before next build | Low | Medium | Acceptable: 5-min lag, then 301 forever via the ledger. |
| State branch (`_poll/site-x`) deleted accidentally | High | Very Low | Branch protection rule; or store ledger as a tag; or fall back to "treat next build as cold" (rebuild everything, write fresh ledger). |
| Multiple devs concurrent dev-server boots burn rate limit | Low | Low | 5 reqs × 5 devs ≪ anonymous limit. |
| WP.com REST shape changes additively (new field) | Low | Low | Zod schemas are permissive about unknown fields. Build keeps working. |
| WP.com REST shape changes breakingly (field removed/retyped) | High | Very Low | Zod throws `WPSchemaError`; build fails. Update schemas in package; PR rebuilds every site against fix. |
| Editor publishes 1000 posts in one go | Low | Very Low | Out of v1 budget (≤ 50 posts). When it happens, revisit. |

---

## 10. Phase Plan

### Phase 0 — Spike (2–3 days, single engineer)

Hard checks, must all pass:
1. Monorepo skeleton boots: `bun install` produces a single `bun.lock`, no nested lockfiles.
2. **TanStack Start SSG → pure-static.** A hello-world `apps/_spike/` builds to `dist/` containing zero server-runtime files. Deploys to Cloudflare Pages with no Workers binding; HTML serves; no functions invoked.
3. **`bun run --parallel --filter '*' dev`** starts a library watcher and an app dev server concurrently with Foreman-prefixed output. If broken, document the workaround.
4. **Bun catalog (#23615)** verified on 1.3.12. If broken, switch to exact pins; document the decision.
5. **TanStack Start `prerender.paths` async hook** works against a real `_fields=slug` query.
6. **`_redirects` file honored by Cloudflare Pages** with a 301 that's actually served.
7. **Photon URLs** survive Cloudflare Pages' default CSP.

### Phase 1 — MVP (1 week)

- `packages/wpcom-rest/` end-to-end (~600 LOC: client, 6 schemas, photon, cache, vite-plugin, redirects, build-plugin, errors, index, tests).
- `apps/site-a/` shipping a real landing page consuming the package.
- `_poll.reusable.yml` + `poll-site-a.yml` + `build-site-a.yml` running, dispatching on diff, committing ledger on success.
- Cloudflare Pages deploy live.
- README covers "how to add a site".

### Phase 2 — N sites + URL hygiene (1 week)

- 2–3 more apps from the `_template`.
- URL ledger + 301 emission tested against a real rename and a real unpublish.
- Reserved-slug failure path tested (publish a page with slug `api`; verify build fails loudly).
- Dev plugin's `/__wp/refresh` endpoint and the editor-facing fingerprint-mismatch overlay.
- Sitemap + robots emitted from the same ledger.

### Phase 3 — Polish (3–5 days)

- CI matrix: lint, typecheck, build-all, deploy.
- Bun-validator pre-commit hook + CI guard.
- Nightly health-check workflow that pings every WP origin (catches WP.com plan changes / private-mode flips).
- Optional: Slack/email notifier on polling-workflow failure.
- Doc-as-code for "how to add a site," runbook for "polling stopped, what now."

**Total: ~3 weeks single engineer to v1.0** with 3 deployed sites. Add a site → ~1 hour total (5 min plumbing + content + design + DNS).

---

## 11. Acceptance Criteria

- [ ] Clean clone → `bun install` → `bun run build` succeeds on green CI in **< 4 min** total wall-clock from a fresh runner.
- [ ] `bun run dev` boots library watcher + all apps with Foreman-style prefixed output, no port collisions.
- [ ] Adding `apps/site-d` from `_template` and pushing yields a deployed site within 10 minutes of the merge.
- [ ] A bug introduced into the package is caught by the CI `build-app` matrix before merge.
- [ ] Each site is independently deployable; deploying site-a doesn't rebuild site-b.
- [ ] Single `bun.lock` exists; no nested lockfile in any workspace.
- [ ] Root `package.json` has only `devDependencies`; no app or package has stray hoisted deps.
- [ ] Each site builds in **< 25s** on CI; full monorepo build **< 90s**.
- [ ] Editor publishes a post → live on the site in **≤ 5 min p95**.
- [ ] Editor renames a published page slug → old URL 301-redirects to new within **≤ 5 min p95**.
- [ ] Editor unpublishes a page → old URL 301-redirects to homepage within **≤ 5 min p95**.
- [ ] Editor publishes a page with a reserved slug → polling workflow shows a failed run with a clear message naming the offending slug.
- [ ] Photon images render in production HTML; a network-pulled inspection shows `i0.wp.com/...` URLs in `<img src>` and `srcset`.
- [ ] `dist/_redirects` and/or `vercel.json` redirects array reflect every removed/renamed slug since the previous build.

---

## 12. Open Questions

1. **TanStack Start `prerender` semantics.** Async hook works? If not, prebuild slug-write workaround. (Phase 0 verifies.)
2. **Bun #23615.** Catalog or exact-pin fallback. (Phase 0 verifies.)
3. **Worker for Slack/email notifications on polling failure.** Out of scope v1; revisit if editors complain about silent breakage.
4. **Sitemap generation cadence.** Same as build cadence (every successful build emits a fresh sitemap from the ledger). Probably fine; revisit if SEO partners want more frequent.
5. **Multi-environment deploys** (preview branches, staging). Out of scope v1; if the org wants per-PR preview URLs, Cloudflare Pages preview deploys are free and auto-wired — just enable.
6. **A site needs CSS variables driven by WP `theme.json`.** Not in v1 budget. If it ships later, the package gains a small `theme.ts` module that fetches `/wp/v2/sites/{id}/global-styles/themes/{slug}` and emits CSS custom properties.

---

## 13. Decisions Log (post-grill)

For traceability — each maps to a question resolved during the v1.2 → v2.0 stress test:

- **Library scope:** local workspace, never published. Auth dropped. Pipeline C dropped. Single entry point. Hand-written schemas.
- **Content topology:** N WP sites, one per app, schema-homogeneous, ≤ 50 posts × ≤ 20 pages × ≤ 100 media each.
- **Auth:** anonymous public reads only.
- **Block rendering:** `dangerouslySetInnerHTML` against `post.content.rendered`; HTML pre-rewritten through Photon.
- **Routing:** content-driven via `prerender.paths` enumerated from `_fields=slug` queries.
- **Rebuild trigger:** polling cron, 5-min interval, content-fingerprint diff, build dispatched only on diff.
- **Workflow organization:** one `_poll.reusable.yml` + N tiny callers + N build workflows + N state branches.
- **Image handling:** hotlink Photon (`i0.wp.com`) with helpers in the package.
- **URL hygiene:** ledger-based 301s for removed (→ `/`) and renamed (old → new); fail-loud on reserved-slug collisions.
- **Dev experience:** single in-memory prefetch on dev-server boot via Vite plugin; `/__wp/refresh` endpoint for manual content refresh; in-build mode same prefetcher with always-fresh.

---
