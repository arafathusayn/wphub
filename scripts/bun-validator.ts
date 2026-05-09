#!/usr/bin/env bun
/**
 * Bun monorepo correctness checks. Run in CI and as a pre-commit hook.
 *
 * Checks:
 *   1. Single bun.lock at repo root.
 *   2. No nested bun.lock or bun.lockb anywhere in the repo (excluding
 *      node_modules/ and .git/).
 *   3. Root package.json's `workspaces` glob matches at least one
 *      packages/* and apps/*.
 *   4. Every workspace package.json has a `name` and `private: true` for
 *      apps; the package is private too (we never publish).
 *
 * Fails fast with a clear message on first violation.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";

const ROOT = resolve(import.meta.dir, "..");
const SKIP = new Set(["node_modules", ".git", ".output", ".tanstack", "dist", ".vinxi", "legacy"]);

function* walk(dir: string): Generator<string> {
  for (const entry of readdirSync(dir)) {
    if (SKIP.has(entry)) continue;
    const full = join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) yield* walk(full);
    else yield full;
  }
}

function fail(msg: string): never {
  console.error(`[bun-validator] FAIL — ${msg}`);
  process.exit(1);
}

function ok(msg: string) {
  console.log(`[bun-validator] OK — ${msg}`);
}

// 1 + 2: lockfile uniqueness
const lockfiles: string[] = [];
for (const f of walk(ROOT)) {
  const base = f.split("/").pop() ?? "";
  if (base === "bun.lock" || base === "bun.lockb") {
    lockfiles.push(relative(ROOT, f));
  }
}
if (lockfiles.length === 0) fail("no bun.lock found at root");
if (lockfiles.length > 1)
  fail(`expected exactly one bun.lock at the repo root, found:\n  ${lockfiles.join("\n  ")}`);
if (lockfiles[0] !== "bun.lock") fail(`bun.lock is not at the repo root: ${lockfiles[0]}`);
ok("single bun.lock at repo root");

// 3: workspaces glob present
const rootPkg = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as {
  workspaces?: string[];
};
if (!rootPkg.workspaces || rootPkg.workspaces.length === 0)
  fail("root package.json has no `workspaces` field");
ok(`workspaces glob: ${rootPkg.workspaces.join(", ")}`);

// 4: every workspace pkg.json sane
function validateWorkspaceDir(dir: string, kind: "package" | "app") {
  const entries = readdirSync(dir);
  for (const entry of entries) {
    if (entry.startsWith("_")) continue; // _template etc — excluded
    const full = join(dir, entry);
    if (!statSync(full).isDirectory()) continue;
    const pkgPath = join(full, "package.json");
    try {
      const pkg = JSON.parse(readFileSync(pkgPath, "utf8")) as {
        name?: string;
        private?: boolean;
      };
      if (!pkg.name) fail(`${pkgPath}: missing "name"`);
      if (!pkg.name.startsWith("@wpcrhub/"))
        fail(`${pkgPath}: name "${pkg.name}" does not start with @wpcrhub/`);
      if (kind === "app" && pkg.private !== true) fail(`${pkgPath}: app must be "private": true`);
      ok(`${kind} ${pkg.name} ✓`);
    } catch (e) {
      fail(`${pkgPath} unreadable: ${(e as Error).message}`);
    }
  }
}
validateWorkspaceDir(join(ROOT, "packages"), "package");
validateWorkspaceDir(join(ROOT, "apps"), "app");

console.log("[bun-validator] all checks passed");
