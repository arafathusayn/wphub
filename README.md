#  headless-wp-crhub

Bun monorepo: one local package (`@wpcrhub/wpcom-rest`) + N TanStack
Start SSG apps that bake WordPress.com content into static HTML at
build time. Per-site polling crons (5-min cadence) detect content
changes and dispatch redeploys; a URL ledger emits `_redirects` when
slugs rename or pages unpublish.

> **Source PRD:** [`PRD.md`](./PRD.md) · **Implementation plan:** see
> the project's plan file at `~/.claude/plans/plan-from-prd-md-mutable-island.md`.

## Layout

```
packages/wpcom-rest/   Local-only TS package: WPClient, Zod schemas,
                       WPCache, ledger + redirects emitters, photon
                       image helpers, wpcomDev() Vite plugin.

apps/site-1/           First production site. Replace this with your
                       real flagship; copy `_template` for additional
                       sites.
apps/_template/        Scaffold (excluded from the workspaces glob).

.github/workflows/
  ci.yml               Lint, typecheck, test, build matrix. PR-blocking.
  health.yml           Nightly WP-origin + deploy probe.
  _poll.reusable.yml   Per-site polling logic.
  poll-site-N.yml      Per-site cron caller.
  build-site-N.yml     Per-site build + Cloudflare Pages deploy.

scripts/
  new-site.sh          Scaffold a new app + its workflows.
  compute-fingerprint.ts  Used by the polling workflow.
  bun-validator.ts     Single-lockfile + per-workspace sanity check.

docs/
  decisions/           ADR-style records of nontrivial choices.
  runbook-*.md         Add-a-site, polling-stopped, build-failed.
```

## Day-to-day

```bash
bun install                                # < 15 s cold
bun run --filter './apps/site-1' dev       # localhost:3000

bun run lint                               # biome
bun run typecheck                          # tsc --noEmit
bun run --filter '@wpcrhub/wpcom-rest' test
bun run build                              # all sites
```

## Add a site

```bash
scripts/new-site.sh site-N <wpcom-blog-id>
bun install
git checkout --orphan _poll/site-N
git rm -rf . && echo '{}' > ledger.json && git add ledger.json && git commit -m "init ledger" && git push -u origin _poll/site-N && git checkout main
```

Detail: [`docs/runbook-add-a-site.md`](./docs/runbook-add-a-site.md).

## Required CI secrets

| Secret | Purpose |
|---|---|
| `CLOUDFLARE_API_TOKEN` | Pages deploys. Scope: Pages:Edit + Account:Read. |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account ID (visible in dashboard URL). |
| `GITHUB_TOKEN` | Auto-provided. Used by polling workflow to dispatch builds and by build workflow to push ledger updates. |

## Stack

- **Bun 1.3.12** — install, run, test, build, publish, dev orchestration.
- **TanStack Start 1.x** — file-based routing + SSG via `prerender: { enabled }`.
- **React 19** — required for Bun's deployment story.
- **Zod 4** — runtime validation in the package.
- **Vite 8 / Vinxi / Nitro** — build pipeline.
- **Biome 2** — single binary lint + format.
- **Cloudflare Pages** — pure-static hosting target.
