#!/usr/bin/env bash
# Scaffold a new app from apps/_template.
#
# Usage:  scripts/new-site.sh <site-name> <wpcom-blog-id>
# Example: scripts/new-site.sh site-2 123456789
set -euo pipefail

if [[ $# -ne 2 ]]; then
  echo "Usage: $0 <site-name> <wpcom-blog-id>" >&2
  exit 2
fi

SITE_NAME="$1"
BLOG_ID="$2"

case "$SITE_NAME" in
  *[!a-z0-9-]*|"")
    echo "Site name must be lowercase + digits + hyphens only" >&2
    exit 2
    ;;
esac

if ! [[ "$BLOG_ID" =~ ^[0-9]+$ ]]; then
  echo "Blog ID must be numeric (got: $BLOG_ID)" >&2
  exit 2
fi

REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
TARGET="$REPO_ROOT/apps/$SITE_NAME"

if [[ -e "$TARGET" ]]; then
  echo "apps/$SITE_NAME already exists" >&2
  exit 1
fi

cp -R "$REPO_ROOT/apps/_template" "$TARGET"

find "$TARGET" -type f \( -name '*.json' -o -name '*.ts' -o -name '*.tsx' -o -name '*.txt' -o -name '*.md' \) \
  -exec perl -i -pe "s/__SITE_NAME__/$SITE_NAME/g" {} \;
find "$TARGET" -type f \( -name '*.json' -o -name '*.ts' -o -name '*.tsx' \) \
  -exec perl -i -pe "s/__WPCOM_BLOG_ID__/$BLOG_ID/g" {} \;

# Activate the real lifecycle scripts (the template ships with no-op
# placeholders so `bun run --filter '*'` doesn't try to build a half-set
# scaffold during normal repo work).
perl -i -0pe '
  s/"dev":\s*"echo[^"]+"\s*&&\s*exit\s+1"/\"dev\": \"vite dev\"/;
  s/"build":\s*"echo .template . skipped. && exit 0"/\"prebuild\": \"bun .\/scripts\/prebuild.ts\",\n    \"build\": \"bun run prebuild && vite build\"/;
  s/"typecheck":\s*"echo .template . skipped. && exit 0"/\"typecheck\": \"bunx tsc --noEmit\"/;
  s/"test":\s*"echo .template . skipped. && exit 0"/\"test\": \"echo no tests\"/;
  s/"lint":\s*"echo .template . skipped. && exit 0",?\n\s*//;
  s/,?\n\s*"_real-[a-z-]+":\s*"[^"]*"//g;
' "$TARGET/package.json"

WORKFLOWS="$REPO_ROOT/.github/workflows"

cat > "$WORKFLOWS/poll-$SITE_NAME.yml" <<EOF
name: poll $SITE_NAME
on:
  schedule:
    - cron: "*/5 * * * *"
  workflow_dispatch: {}

jobs:
  poll:
    uses: ./.github/workflows/_poll.reusable.yml
    with:
      blog_id: "$BLOG_ID"
      build_workflow: build-$SITE_NAME.yml
      state_branch: _poll/$SITE_NAME
    secrets: inherit
EOF

cat > "$WORKFLOWS/build-$SITE_NAME.yml" <<EOF
name: build $SITE_NAME
on:
  workflow_dispatch:
    inputs:
      fingerprint:
        description: Content fingerprint from polling (committed on success)
        required: false
        type: string

permissions:
  contents: write

env:
  SITE: $SITE_NAME
  STATE_BRANCH: _poll/$SITE_NAME
  WPCOM_BLOG_ID: "$BLOG_ID"
  CF_PROJECT: wpcrhub-$SITE_NAME

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: oven-sh/setup-bun@v2
        with: { bun-version: 1.3.12 }
      - run: bun install --frozen-lockfile
      - name: Materialise the previous ledger
        id: state
        run: |
          set -euo pipefail
          STATE_DIR="\$RUNNER_TEMP/state"
          mkdir -p "\$STATE_DIR"
          if git fetch origin "\$STATE_BRANCH" 2>/dev/null; then
            git show "origin/\$STATE_BRANCH:ledger.json" > "\$STATE_DIR/ledger.json" || echo "{}" > "\$STATE_DIR/ledger.json"
          else
            echo "{}" > "\$STATE_DIR/ledger.json"
          fi
          echo "dir=\$STATE_DIR" >> "\$GITHUB_OUTPUT"
      - name: Build
        env:
          WPCRHUB_STATE_DIR: \${{ steps.state.outputs.dir }}
          WPCRHUB_STATE_OUT: \${{ steps.state.outputs.dir }}/new-ledger.json
          WPCRHUB_FINGERPRINT: \${{ inputs.fingerprint }}
        run: bun run --filter './apps/$SITE_NAME' build
      - name: Deploy
        uses: cloudflare/wrangler-action@v3
        with:
          apiToken: \${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: \${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          command: pages deploy apps/$SITE_NAME/.output/public --project-name=\${{ env.CF_PROJECT }} --branch=main --commit-dirty=true
      - name: Commit ledger
        env:
          STATE_DIR: \${{ steps.state.outputs.dir }}
          GIT_AUTHOR_NAME: \${{ github.actor }}
          GIT_AUTHOR_EMAIL: \${{ github.actor }}@users.noreply.github.com
          GIT_COMMITTER_NAME: \${{ github.actor }}
          GIT_COMMITTER_EMAIL: \${{ github.actor }}@users.noreply.github.com
        run: |
          set -euo pipefail
          [ -f "\$STATE_DIR/new-ledger.json" ] || { echo "::warning::no ledger"; exit 0; }
          WORK="\$RUNNER_TEMP/state-worktree"
          if git ls-remote --exit-code origin "\$STATE_BRANCH" >/dev/null 2>&1; then
            git fetch origin "\$STATE_BRANCH"
            git worktree add "\$WORK" "origin/\$STATE_BRANCH"
          else
            git worktree add --no-checkout -b "\$STATE_BRANCH" "\$WORK"
          fi
          cp "\$STATE_DIR/new-ledger.json" "\$WORK/ledger.json"
          (cd "\$WORK" && git add ledger.json && git commit -m "build $SITE_NAME: ledger \${{ inputs.fingerprint }}" && git push origin "HEAD:\$STATE_BRANCH")
EOF

echo "✓ Scaffolded apps/$SITE_NAME with blog_id=$BLOG_ID"
echo "  Next steps:"
echo "  1. bun install"
echo "  2. git checkout --orphan _poll/$SITE_NAME && git rm -rf . && echo '{}' > ledger.json && git add ledger.json && git commit -m 'init ledger' && git push -u origin _poll/$SITE_NAME && git checkout main"
echo "  3. Create a Cloudflare Pages project named 'wpcrhub-$SITE_NAME' (or edit CF_PROJECT in build-$SITE_NAME.yml)"
echo "  4. Push the new files; the polling cron starts on the next */5 minute boundary"
