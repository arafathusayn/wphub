# Runbook — Add a new landing-page site

End-to-end, ~10 minutes. Does not require any code changes — purely
scaffolding + workflows + a Cloudflare Pages project.

## Prerequisites

- A WordPress.com site you own with content ready to ship.
- Its numeric `blog_id` (find at `https://public-api.wordpress.com/rest/v1.1/sites/<your-domain>` → `ID`).
- Repo write access (you'll push a branch + an orphan ledger branch).
- Cloudflare account with a Pages slot to spare.

## Steps

```bash
# 1. Scaffold from the template.
scripts/new-site.sh site-N <BLOG_ID>

# 2. Install the new app's deps.
bun install

# 3. Initialise the orphan state branch (holds ledger.json only).
git checkout --orphan _poll/site-N
git rm -rf .
echo '{}' > ledger.json
git add ledger.json
git commit -m "init ledger for site-N"
git push -u origin _poll/site-N
git checkout main

# 4. Create the Cloudflare Pages project.
#    Dashboard → Workers & Pages → Create → Pages → Direct Upload (the
#    build-site-N workflow uploads via wrangler; no Git integration needed).
#    Name: wpcrhub-site-N (must match CF_PROJECT in build-site-N.yml).

# 5. Commit the new app + workflows.
git add apps/site-N .github/workflows/poll-site-N.yml .github/workflows/build-site-N.yml
git commit -m "feat: add site-N"
git push

# 6. Add to the nightly health check.
#    Edit .github/workflows/health.yml → matrix.target → add the row.

# 7. (One-time, if not already set.) Add the secrets:
#    - CLOUDFLARE_API_TOKEN  (Pages: Edit, Account: Read)
#    - CLOUDFLARE_ACCOUNT_ID (visible in CF dashboard URL)
```

The polling cron starts on the next `*/5` minute boundary; first build
takes ~30–60s on Cloudflare's runner.

## Common slips

- **`@wpcrhub/site-N` is private**, so `bun publish` won't try to push it. The validator (`scripts/bun-validator.ts`) enforces this in CI.
- **Reserved-slug guard.** `apps/site-N/reserved-slugs.json` ships with the framework defaults. Add any site-specific blacklist (e.g. competing brand keywords) before launch.
- **Explicit-route slugs.** If you add an explicit React route (e.g. `routes/about.tsx`), add `"about"` to the `EXPLICIT_ROUTE_SLUGS` set in `apps/site-N/vite.config.ts` so the catch-all doesn't double-render.
