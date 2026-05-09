# Runbook — Build failed

Builds fail in three places. Diagnose by reading the workflow logs from
the bottom up.

## A. `prebuild` (Bun script) failed

Fastest tell: the workflow log shows `[prebuild] FAIL — ...`.

| Symptom | Cause | Fix |
|---|---|---|
| `WPReservedSlugError: Reserved slug collision: <list>` | Editor published a page whose slug matches a framework path. | Rename in WP-admin. Next poll picks up the change. |
| `WPHttpError: WP REST HTTP 401 ...` | Site is in Coming Soon / Private mode, or WP.com is rate-limiting. | Launch the site in WP-admin, or wait. |
| `WPHttpError: WP REST HTTP 5xx ...` | WP.com is up but flaky. | Re-run the workflow once. If it fails twice, escalate to WP support. |
| `WPSchemaError: ... validation failed for ...` | WP REST changed a field shape (rare — the schemas are permissive). | Update the relevant Zod schema in `packages/wpcom-rest/src/schemas/`, open a PR; the CI matrix re-runs every site against the proposed change. |

## B. `vite build` (TanStack Start) failed

| Symptom | Cause | Fix |
|---|---|---|
| `[unhandledRejection] Error: Failed to fetch /<route>` | A route loader threw during prerender. Most often the loader's Zod schema rejected the response. | Look at the loader's `_fields=` projection; ensure the requested fields match what the schema requires. The package's schemas are already permissive about `_fields=`, but a typo in a fetched field name surfaces here. |
| `Module ... has been externalized for browser compatibility` (warning) | A `node:` builtin landed in a browser-bound chunk. | Usually harmless when the offender is `node:crypto` from `cache.ts`'s `fingerprint()` (server-only). If a real client chunk imports `node:*`, fix it. |
| Build hangs at `transforming...` for > 60 s | A loader is making real-time fetches inside the React render path (not the loader function). | Move the fetch into the loader; render only reads from the fetched data. |

## C. Cloudflare Pages deploy failed

| Symptom | Cause | Fix |
|---|---|---|
| `Authentication error` | `CLOUDFLARE_API_TOKEN` missing/expired/wrong scope. | Reissue with `Pages:Edit` + `Account:Read`. |
| `Could not find project '<name>'` | `CF_PROJECT` env in the build workflow doesn't match the Pages project name. | Edit the workflow OR rename the CF project. |
| Deploy succeeds but the site shows old content | CF Pages cached the previous deploy. | CF dashboard → Caching → Purge Everything. |

## After a successful manual fix

If you bypassed polling (`gh workflow run build-site-X.yml -f fingerprint=manual-...`),
the build commits the new ledger to `_poll/site-X` on success. The next
polling cycle compares against that committed fingerprint; if WP content
hasn't changed since, polling is a no-op. Steady state is restored.

## Things that should never fail in CI

If `lint`, `typecheck`, `bun-validator`, or `test-package` fail in
`ci.yml`, the local build should also fail — re-run the same script
locally and fix before pushing. The matrix `build-app` job catches
package regressions specifically; if it fails, the package change is
the cause, not the app.
