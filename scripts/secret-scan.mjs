#!/usr/bin/env node
/**
 * scripts/secret-scan.mjs — high-signal secret detection for the working tree
 * (release pipeline) or the staged diff (pre-commit hook).
 *
 * Uses gitleaks when the binary is available (preferred, full rule set);
 * otherwise falls back to the curated patterns below. Deliberately errs on
 * the side of LOW false positives: it looks for concrete token shapes, not
 * generic "key = value" noise. Placeholders in .env.example and docs/ are
 * allowlisted.
 */
import { spawnSync } from "node:child_process";

const args = process.argv.slice(2);
const staged = args.includes("--staged");

// Prefer gitleaks when installed.
const gitleaks = spawnSync("gitleaks", ["--version"], { encoding: "utf8" });
if (gitleaks.status === 0) {
  const gitleaksArgs = staged
    ? ["protect", "--staged", "--redact", "-v"]
    : ["detect", "--redact", "-v", "--no-banner"];
  const r = spawnSync("gitleaks", gitleaksArgs, { stdio: "inherit" });
  process.exit(r.status ?? 1);
}

const PATTERNS = [
  {
    name: "GitHub personal access token",
    re: /\bghp_[A-Za-z0-9]{36}\b/,
  },
  {
    name: "GitHub fine-grained token",
    re: /\bgithub_pat_[A-Za-z0-9_]{22,}\b/,
  },
  {
    name: "Cloudflare API token (cfat_)",
    re: /\bcfat_[A-Za-z0-9_-]{20,}\b/,
  },
  {
    name: "Cloudflare API token (v4 opaque)",
    re: /\b[A-Za-z0-9_-]{40}\b(?=.*cloudflare.*token|.*CLOUDFLARE_API_TOKEN)/i,
    skip: true, // too generic as a standalone pattern — see KEY=value rule instead
  },
  {
    name: "AWS access key id",
    re: /\bAKIA[0-9A-Z]{16}\b/,
  },
  {
    name: "Legacy hosted-DB secret key",
    re: /\bsb_secret_[A-Za-z0-9_-]{20,}\b/,
  },
  {
    name: "service_role JWT (any provider)",
    re: /eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.eyJpc3[a-zA-Z0-9_-]{10,}\.eyJyb2xlIjoic2VydmljZV9yb2xlI/,
  },
  {
    name: "Private key block",
    re: /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  },
  {
    name: "Live secret in key=value assignment",
    re: /\b(CLOUDFLARE_API_TOKEN|VAULT_ENCRYPTION_KEY|SMS_API_KEY|BOOTSTRAP_ADMIN_TOKEN|OPS_INTERNAL_TOKEN|TURNSTILE_SECRET_KEY)\s*[:=]\s*["']?[A-Za-z0-9+/=_-]{16,}["']?\s*$/i,
  },
  {
    name: "Credentialed service URL (any provider)",
    // Catches credential-bearing URLs of any media/DB provider;
    // placeholder prose (scheme://key:secret@host) must not match.
    re: /[a-z][a-z0-9+.-]*:\/\/\d{6,}:[A-Za-z0-9_-]{20,}@[a-z0-9-]+/i,
  },
];

const ALLOW_PATHS = [
  /^\.env\.example$/,
  /^docs\//,
  /^\.gitleaks\.toml$/,
  /node_modules\//,
  /^\.open-next\//,
  /^\.next\//,
  /^\.wrangler\//,
  /package-lock\.json$/,
];

function getScanTarget() {
  if (staged) {
    const r = spawnSync("git", ["diff", "--cached", "--name-only"], { encoding: "utf8" });
    if (r.status !== 0) return { files: [], error: "git diff failed" };
    return { files: r.stdout.split("\n").filter(Boolean), error: null };
  }
  const r = spawnSync("git", ["ls-files"], { encoding: "utf8" });
  if (r.status !== 0) return { files: [], error: "git ls-files failed" };
  return { files: r.stdout.split("\n").filter(Boolean), error: null };
}

const { files, error } = getScanTarget();
if (error) {
  console.error(`[secret-scan] ${error}`);
  process.exit(1);
}

import { readFileSync } from "node:fs";

let findings = 0;
for (const file of files) {
  if (ALLOW_PATHS.some((p) => p.test(file))) continue;
  let content;
  try {
    content = readFileSync(file, "utf8");
  } catch {
    continue; // binary or deleted
  }
  for (const { name, re, skip } of PATTERNS) {
    if (skip) continue;
    const m = content.match(re);
    if (m) {
      const line = content.slice(0, m.index ?? 0).split("\n").length;
      console.error(`\x1b[31m[secret-scan] ${file}:${line} — possible ${name}\x1b[0m`);
      console.error(`                  ${m[0].slice(0, 12)}…(redacted)`);
      findings++;
    }
  }
}

if (findings > 0) {
  console.error(`\x1b[31m[secret-scan] ${findings} potential secret(s) found — commit blocked.\x1b[0m`);
  console.error("If this is a false positive, extend the allowlist in scripts/secret-scan.mjs (with a reason).");
  process.exit(1);
}

console.log(`[secret-scan] clean (${files.length} files scanned${staged ? ", staged only" : ""}).`);
console.log("[secret-scan] note: gitleaks not found — using the built-in pattern set. Install gitleaks for the full rule set.");
process.exit(0);
