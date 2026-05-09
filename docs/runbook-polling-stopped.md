# Runbook — Polling stopped / "the site didn't update"

Editor publishes content; expects the site live within ~5 minutes; nothing
happens. Diagnostic order, fastest to slowest.

## 1. Did the editor really publish?

```bash
BLOG_ID=...
curl -s "https://public-api.wordpress.com/wp/v2/sites/$BLOG_ID/posts?per_page=1&orderby=modified&order=desc&_fields=slug,modified" | jq
```

If `modified` is older than the last expected publish, the editor saved
a draft, not a published post. Coach + close.

## 2. Is the polling workflow running?

GitHub → Actions → "poll site-X". The default schedule is `*/5 * * * *`,
but GHA cron drifts under load and can pause after **60 days of repo
inactivity** (push something to wake it up).

If the most recent run is hours old, force-run it:

```bash
gh workflow run poll-site-X.yml
```

## 3. Is the polling workflow detecting a change?

Check the latest run's logs. Two terminal states:

- **"Fingerprint unchanged. Nothing to do."** — the polling job sees
  the same fingerprint as the last successful build. Either:
  - The fingerprint inputs missed the change (e.g., a `/media` upload
    that's intentionally not in our 2-endpoint fingerprint — it is,
    by design, only `posts` + `pages`). Force a rebuild manually.
  - The state-branch ledger is stale because a previous build deploy
    failed but the polling workflow doesn't know. Check `_poll/site-X`'s
    ledger.json fingerprint vs the current fingerprint — if they match
    yet content is newer, run **step 5**.
- **"Content changed → dispatching build-site-X.yml"** — polling did
  its job. Continue at step 4.

## 4. Is the build workflow failing?

GitHub → Actions → "build site-X" → most recent run.

- **prebuild fail with `WPReservedSlugError`**: editor published a page
  whose slug collides with a framework path (`/api`, `/sitemap`, etc.).
  The error lists the offending `(id, slug)` pair. Tell the editor to
  rename in WP-admin; next 5-min poll picks it up automatically.
- **Cloudflare deploy fail**: usually CF API token missing or expired.
  Settings → Secrets → `CLOUDFLARE_API_TOKEN`. Token needs `Pages:Edit` +
  `Account:Read`.
- **WP REST 401 on `/posts` or `/pages`**: site flipped to Coming Soon /
  Private mode. Editor needs to launch in WP-admin first. The nightly
  health check (`health.yml`) catches this within 24h; for faster signal,
  hook it to Slack.

## 5. Force-redeploy with the same fingerprint

If the ledger is in a "looks fine but isn't" state:

```bash
gh workflow run build-site-X.yml -f fingerprint="manual-$(date +%s)"
```

This bypasses the polling diff and runs the build/deploy. The ledger gets
re-written on success.

## 6. Reset the ledger (last resort)

If the state branch is genuinely corrupt:

```bash
git push origin --delete _poll/site-X
git checkout --orphan _poll/site-X
git rm -rf .
echo '{}' > ledger.json
git add ledger.json
git commit -m "reset ledger for site-X"
git push -u origin _poll/site-X
git checkout main
gh workflow run build-site-X.yml
```

The next build starts fresh: every existing slug is "added" (no
redirects emitted), and future renames/unpublishes diff against this
new baseline.
