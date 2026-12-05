#!/usr/bin/env node
/**
 * scripts/setup-hooks.mjs — wires the repo-local git hooks.
 * Runs automatically on `npm install` (npm "prepare" script); idempotent.
 */
import { spawnSync } from "node:child_process";

const r = spawnSync("git", ["config", "core.hooksPath", ".githooks"], { stdio: "inherit" });
if (r.status !== 0) {
  console.warn("[hooks] could not set core.hooksPath (not a git repo?) — skipping.");
}
