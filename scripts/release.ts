#!/usr/bin/env node
/**
 * scripts/release.ts — the single release pipeline for JxShoes.
 *
 * Runs: lint → typecheck → tests → worker build → secret scan →
 *       D1 Time Travel backup bookmark → D1 migrations → wrangler deploy →
 *       post-deploy smoke test.
 *
 * Every step fails loudly: the script exits non-zero and names the failing
 * step. Deploys are driven from the local machine only (no CI service);
 * credentials come from the environment, never from the repo:
 *
 *   CLOUDFLARE_API_TOKEN   (required for migrate/deploy)
 *   CLOUDFLARE_ACCOUNT_ID  (required for migrate/deploy)
 *
 * Usage:
 *   npm run release                       # full pipeline, staging
 *   npm run release -- --env production   # full pipeline, production
 *   npm run release -- --skip-deploy      # checks only (lint/types/tests/build/scan)
 *   npm run release -- --url URL          # smoke-test an explicit base URL
 *
 * Rollback: the D1 bookmark printed below is the restore point; see
 * docs/deployment.md for the full rollback procedure.
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

interface Environment {
  wranglerEnv: string;
  d1Database: string;
  /** Base URL override when the deploy output cannot be parsed. */
  baseUrl?: string;
}

const ENVIRONMENTS: Record<string, Environment> = {
  staging: { wranglerEnv: "staging", d1Database: "jxshoes-staging" },
  production: { wranglerEnv: "production", d1Database: "jxshoes-prod" },
};

const args = process.argv.slice(2);
const flag = (name: string): string | undefined => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const has = (name: string): boolean => args.includes(`--${name}`);

const envName = flag("env") ?? "staging";
const env = ENVIRONMENTS[envName];
const deployEnabled = !has("skip-deploy");
const migrateEnabled = deployEnabled && !has("skip-migrate");
const urlOverride = flag("url");
const skipBackup = has("skip-backup");

if (!env) {
  console.error(`Unknown environment "${envName}". Valid: ${Object.keys(ENVIRONMENTS).join(", ")}`);
  process.exit(1);
}

let deployedUrl: string | undefined;
let bookmarkId: string | undefined;

const banner = (text: string) =>
  console.log(`\n\x1b[1m\x1b[36m──────── ${text} ────────\x1b[0m`);

function step(name: string, fn: () => boolean | Promise<boolean>): Promise<boolean> {
  const start = Date.now();
  banner(name);
  try {
    const result = fn();
    const finish = (ok: boolean): boolean => {
      const secs = ((Date.now() - start) / 1000).toFixed(1);
      console.log(ok ? `\x1b[32m✓ ${name} (${secs}s)\x1b[0m` : `\x1b[31m✗ ${name} FAILED (${secs}s)\x1b[0m`);
      return ok;
    };
    if (result instanceof Promise) {
      return result.then(finish, (e) => {
        console.error(`\x1b[31m✗ ${name} crashed:\x1b[0m`, e);
        return false;
      });
    }
    return Promise.resolve(finish(result));
  } catch (e) {
    console.error(`\x1b[31m✗ ${name} crashed:\x1b[0m`, e);
    return Promise.resolve(false);
  }
}

/** Run a command, inherit stdio. Returns success. */
function run(cmd: string, cmdArgs: string[]): boolean {
  const r = spawnSync(cmd, cmdArgs, { stdio: "inherit", shell: false, cwd: process.cwd() });
  return r.status === 0;
}

/** Run a command capturing stdout. Returns { ok, stdout }. */
function capture(cmd: string, cmdArgs: string[]): { ok: boolean; stdout: string; stderr: string } {
  const r = spawnSync(cmd, cmdArgs, { encoding: "utf8", shell: false, cwd: process.cwd() });
  return { ok: r.status === 0, stdout: r.stdout ?? "", stderr: r.stderr ?? "" };
}

const npm = (script: string): boolean => run("npm", ["run", script]);

async function main(): Promise<void> {
  // ── Preflight ─────────────────────────────────────────────────────────────
  const preflightOk = await step("Preflight", () => {
    if (!deployEnabled) {
      console.log("Checks-only run (--skip-deploy): Cloudflare credentials not required.");
      return true;
    }
    const missing = ["CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ACCOUNT_ID"].filter((v) => !process.env[v]);
    if (missing.length) {
      console.error(
        `Missing required environment variables: ${missing.join(", ")}.\n` +
          `Export them before releasing (they are never committed to the repo).`
      );
      return false;
    }
    console.log(`Environment: ${envName} (D1: ${env.d1Database})`);
    return true;
  });
  if (!preflightOk) fail("preflight");

  // ── 1. Lint ───────────────────────────────────────────────────────────────
  if (!(await step("Lint (eslint)", () => npm("lint")))) fail("lint");

  // ── 2. Typecheck ──────────────────────────────────────────────────────────
  if (!(await step("Typecheck (tsc --noEmit)", () => run("npx", ["tsc", "--noEmit"])))) fail("typecheck");

  // ── 3. Tests ──────────────────────────────────────────────────────────────
  if (!(await step("Tests (vitest)", () => npm("test")))) fail("tests");

  // ── 4. Worker build ───────────────────────────────────────────────────────
  if (!(await step("Build (opennextjs-cloudflare)", () => npm("build:worker")))) fail("build");
  if (!existsSync(resolve(".open-next/worker.js"))) fail("build output .open-next/worker.js missing");

  // ── 5. Secret scan ───────────────────────────────────────────────────────
  if (!(await step("Secret scan", () => run("node", ["scripts/secret-scan.mjs"])))) fail("secret scan");

  if (deployEnabled) {
    // ── 6. D1 backup (export + Time Travel restore point) ───────────────────
    if (migrateEnabled) {
      if (skipBackup) {
        console.log("\x1b[33m⚠ D1 backup SKIPPED (--skip-backup) — migration will run without a restore point.\x1b[0m");
      } else if (
        !(await step("D1 backup (export + Time Travel point)", () => {
          const stamp = new Date().toISOString().replace(/[:.]/g, "-");
          const exportPath = `backups/${env.d1Database}-${stamp}.sql`;
          // Portable file backup (works on every wrangler version).
          const r = capture("npx", [
            "wrangler",
            "d1",
            "export",
            env.d1Database,
            "--remote",
            "--output",
            exportPath,
          ]);
          if (!r.ok || !existsSync(resolve(exportPath))) {
            console.error(r.stdout + r.stderr);
            console.error(
              `D1 export failed for ${env.d1Database}.\n` +
                `Refusing to migrate without a backup. Create the database or pass --skip-backup to override.`
            );
            return false;
          }
          bookmarkId = stamp; // restore reference
          console.log(`Backup file: ${exportPath}`);
          // Newer wranglers also support a Time Travel bookmark — best effort.
          const b = capture("npx", ["wrangler", "d1", "time-travel", "bookmark", env.d1Database, "--remote"]);
          if (b.ok) {
            console.log("Time Travel bookmark created (in addition to the file export).");
          } else {
            console.log(
              "Time Travel bookmark subcommand unavailable in this wrangler — the file export above is the restore point; wrangler d1 time-travel restore can also target the pre-migration timestamp."
            );
          }
          return true;
        }))
      ) {
        fail("d1 backup");
      }
    }

    // ── 7. D1 migrations ───────────────────────────────────────────────────
    if (migrateEnabled) {
      if (
        !(await step("D1 migrations", () =>
          run("npx", [
            "wrangler",
            "d1",
            "migrations",
            "apply",
            env.d1Database,
            "--remote",
            "--env",
            env.wranglerEnv,
          ])
        ))
      ) {
        fail("d1 migrations");
      }
    }

    // ── 8. Deploy ──────────────────────────────────────────────────────────
    // 8a. The ops Worker first (WebSocket presence, DO rate limiting,
    //     email/SMS queue consumers) — the main Worker binds to it via the
    //     OPS service binding, so the target must exist before deploy.
    if (deployEnabled) {
      if (
        !(await step(`Deploy ops Worker (env ${envName})`, () => {
          const r = capture("npx", [
            "wrangler",
            "deploy",
            "--env",
            env.wranglerEnv,
            "-c",
            "workers/ops/wrangler.jsonc",
          ]);
          process.stdout.write(r.stdout);
          process.stderr.write(r.stderr);
          return r.ok;
        }))
      ) {
        fail("ops deploy");
      }
    }
    // 8b. Main Worker.
    if (
      !(await step(`Deploy (wrangler, env ${envName})`, () => {
        const r = capture("npx", ["wrangler", "deploy", "--env", env.wranglerEnv]);
        process.stdout.write(r.stdout);
        process.stderr.write(r.stderr);
        if (!r.ok) {
          console.error("wrangler deploy failed — see output above.");
          return false;
        }
        const match = r.stdout.match(/https:\/\/[a-zA-Z0-9.-]+\.workers\.dev/);
        deployedUrl = urlOverride ?? env.baseUrl ?? match?.[0];
        if (!deployedUrl) {
          console.error(
            "Could not determine the deployed URL from wrangler output. Pass --url to smoke-test explicitly."
          );
          return false;
        }
        console.log(`Deployed URL: ${deployedUrl}`);
        return true;
      }))
    ) {
      fail("deploy");
    }

    // ── 9. Smoke test ──────────────────────────────────────────────────────
    if (deployedUrl) {
      const url = deployedUrl;
      if (!(await step("Smoke test", () => smokeTest(url)))) fail("smoke test");
    }
  }

  // ── Summary ──────────────────────────────────────────────────────────────
  banner("Release summary");
  console.log(`Environment:      ${envName}`);
  console.log(`D1 database:      ${env.d1Database}`);
  console.log(`Backup:            ${bookmarkId ? `backups/${env.d1Database}-${bookmarkId}.sql` : (skipBackup ? "SKIPPED" : "created")}`);
  console.log(`Deployed URL:     ${deployedUrl ?? "— (checks-only run)"}`);
  console.log(`Rollback:         docs/deployment.md § Rollback`);
  console.log("\n\x1b[32mRelease completed successfully.\x1b[0m");
  process.exit(0);
}

function fail(stepName: string): never {
  console.error(`\n\x1b[31m✗✗✗ RELEASE ABORTED at step: ${stepName}\x1b[0m`);
  console.error("Fix the failure above and re-run. Nothing was deployed after the failing step.");
  process.exit(1);
}

async function smokeTest(baseUrl: string): Promise<boolean> {
  const checks: Array<{ name: string; url: string; validate: (res: Response) => boolean | Promise<boolean> }> = [
    {
      name: "GET / → 200",
      url: `${baseUrl}/`,
      validate: (res) => res.status === 200,
    },
    {
      name: "GET /robots.txt → 200",
      url: `${baseUrl}/robots.txt`,
      validate: (res) => res.status === 200,
    },
    {
      name: "GET /api/public/settings → 200 JSON",
      url: `${baseUrl}/api/public/settings`,
      validate: async (res) => {
        if (res.status !== 200) return false;
        try {
          await res.json();
          return true;
        } catch {
          return false;
        }
      },
    },
  ];

  const attempts = 3;
  for (const check of checks) {
    let ok = false;
    for (let attempt = 1; attempt <= attempts; attempt++) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 15_000);
        const res = await fetch(check.url, { redirect: "manual", signal: controller.signal });
        clearTimeout(timer);
        ok = await check.validate(res);
        if (ok) break;
      } catch {
        // network/timeout — retry
      }
      if (attempt < attempts) {
        console.log(`  retry ${attempt}/${attempts - 1} for ${check.name}…`);
        await new Promise((r) => setTimeout(r, 3000 * attempt));
      }
    }
    console.log(`${ok ? "✓" : "✗"} ${check.name}`);
    if (!ok) {
      console.error(`Smoke check failed: ${check.name} (${check.url})`);
      return false;
    }
  }
  return true;
}

void main();
