# Runbook — Cloudflare Pages deploy (Phase 0.5)

This runbook closes Phase 0 by deploying `apps/_spike/` to Cloudflare Pages and verifying two PRD §10 checks against the live URL: `_redirects` honored (#6) and Photon images survive the default CSP (#7).

The repo is fully prepared for this. Follow the manual steps below; total time ≈ 10 minutes.

---

## 0. Prereq — push the repo to GitHub

Cloudflare Pages clones from a Git provider. If you don't have a remote set yet:

```bash
gh repo create wpcrhub/headless-wp-crhub \
    --private \
    --source=. \
    --push \
    --description "Bun monorepo + TanStack Start SSG for headless WP.com"
```

Or use any name/visibility you prefer. After the push, verify:

```bash
git remote -v          # should show origin
git log --oneline -5   # all four Phase-0 commits visible
```

---

## 1. Create the Pages project

In the Cloudflare dashboard → **Workers & Pages → Create → Pages → Connect to Git**.

| Field | Value |
|---|---|
| Repository | `<your-org>/headless-wp-crhub` |
| Production branch | `main` |
| Framework preset | **None** (we're shipping pure-static; the framework presets assume SSR/Workers) |
| Build command | `bun install --frozen-lockfile && bun run --filter './apps/_spike' build` |
| Build output directory | `apps/_spike/.output/public` |
| Root directory | _(leave blank — repo root)_ |
| Environment variables | _none required_ |

Hit **Save and Deploy**. The first build runs ~30–60 s (mostly install).

---

## 2. Verify check #6 — `_redirects` honored

The fixture is already in `apps/_spike/public/_redirects`:

```
/test-redirect  /p/hello-world  301
```

After the deploy lands, curl the published URL:

```bash
DEPLOY_URL=https://<your-project>.pages.dev   # or your custom domain

curl -sI "$DEPLOY_URL/test-redirect"
# expect:  HTTP/2 301
# expect:  location: /p/hello-world
```

If you see `200` and the homepage instead, check the build log to confirm `_redirects` was copied to the publish directory. The file must end up at the **root** of `.output/public/` — already verified locally:

```bash
ls apps/_spike/.output/public/_redirects   # exists, 209 B
```

If the build succeeded but `_redirects` isn't honored, the most likely cause is the wrong "Build output directory" — it must be `apps/_spike/.output/public` (note: `.output/public`, not `dist/`).

---

## 3. Verify check #7 — Photon CSP

The fixture is in `apps/_spike/src/routes/index.tsx` — a deliberate `<img>` whose `src` points at Cloudflare-hosted-WP-image rewriter (`i0.wp.com`):

```
https://i0.wp.com/wpcrhub.wordpress.com/wp-content/uploads/2026/04/members-1.jpg?w=1200&q=80&auto=format
```

After deploy, open the homepage in a browser and check:

1. **The image renders.** It's an open-plan office shot. If it's broken, the network request was blocked.
2. **DevTools → Console.** No `Refused to load the image … because it violates the following Content Security Policy directive` errors.
3. **DevTools → Network.** The request to `i0.wp.com/...` returns `200` with `content-type: image/webp` (or `image/jpeg` on browsers that don't accept WebP).

Cloudflare Pages by default does **not** set a CSP — `img-src` is wide open and Photon URLs work without configuration. If you've added a custom CSP via `_headers` later, you'd need `img-src 'self' https://i0.wp.com https://*.wp.com data:` or similar.

A backup verification, no browser needed:

```bash
curl -sI "https://i0.wp.com/wpcrhub.wordpress.com/wp-content/uploads/2026/04/members-1.jpg?w=400" \
    -H "Accept: image/webp,image/avif,*/*"
# expect: HTTP/2 200
# expect: content-type: image/webp (or image/jpeg)
```

---

## 4. Cross-check from Phase 0.3

The deployed site should also serve the prerendered home + post pages with WP content baked in:

```bash
curl -sL "$DEPLOY_URL/" | grep -c 'Member spotlight'        # ≥ 1
curl -sL "$DEPLOY_URL/p/hello-world/" | grep -c 'Hello World!' # ≥ 1
curl -sL "$DEPLOY_URL/p/5-things-to-ask-before-signing-up-to-a-co-working-space/" \
    | grep -c '5 things to ask'                              # ≥ 1
```

All three return `1`+ → the SSG output is intact through deploy.

---

## 5. Mark Phase 0 closed

Once checks #6 and #7 pass on the live URL, Phase 0 is complete. Record the production URL in the project README and move to Phase 1 (replace `_spike` with `apps/site-1`, build out the package, wire polling/build workflows + state branch). See `PRD.md` §10.

If anything fails, paste the build log output and the failing curl response into a follow-up PR comment — the most common failures are:
- Build directory wrong → 404 everywhere
- `bun` not in CF build image → "command not found: bun" (CF Pages includes Bun by default since 2024; double-check by adding `bun --version` as the first line of the build command if needed)
- Frozen lockfile mismatch → make sure `bun.lock` is committed and up to date
