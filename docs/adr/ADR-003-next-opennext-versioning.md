# ADR-003: Resolve the unsupported Next.js version flag

- **Status:** Accepted (2026-12-05)
- **Context:** M1 bootstrap, Task 6
- **Deciders:** Agent (per standing authorization); owner informed via worklog

## Context

The imported engine built with:

- `next@15.5.28`
- `@opennextjs/cloudflare@1.20.12`
- `npm run build:worker` = `opennextjs-cloudflare build --dangerouslyUseUnsupportedNextVersion`

The flag told OpenNext to proceed even though the installed Next version is
outside its supported range. OpenNext docs
(https://opennext.js.org/cloudflare, "Supported Next.js versions"):
"All minor and patch versions of Next.js 16 and the latest minor of Next.js
15 are supported. The minimum versions are raised when Next.js releases
security fixes. Check the `next` peer dependency of `@opennextjs/cloudflare`
for the exact range supported by your version of the adapter."

For `@opennextjs/cloudflare@1.20.20` (latest at decision time) the peer
range is `next >=15.5.29 <16 || >=16.4.5`.

## Decision

Pin the exact supported combination and drop the flag:

- `next`: `15.5.28` → **`15.5.29`** (one patch release; the minimum
  supported version of the latest Next 15 minor — the range floor moves with
  security patches, so patch upgrades are expected maintenance).
- `@opennextjs/cloudflare`: `^1.20.12` → **`^1.20.20`** (same minor, latest
  patch).
- `eslint-config-next`: `^16.4.2` (a pre-existing mismatch — v16 rules with
  Next 15) → **`15.5.29`** to match the framework version.
- `build:worker` no longer passes `--dangerouslyUseUnsupportedNextVersion`.

Verification: lint, `tsc --noEmit`, vitest (27 tests) and
`opennextjs-cloudflare build` all pass with no unsupported-version warning;
staging redeployed via `npm run release` (see worklog for the version id).

## Alternatives considered

1. **Keep the flag** — rejected: it silences adapter-compatibility guarantees
   on every build and hides drift that surfaces as runtime breakage.
2. **Upgrade to Next 16.5** — deferred: a major-version migration (new proxy
   architecture replacing middleware, breaking changes) belongs to its own
   milestone with its own test pass, not a bootstrap rebrand task. The
   repository stays on the supported "latest minor of Next.js 15" track.
3. **Switch to vinext** — deferred: Cloudflare's current Workers guide
   (developers.cloudflare.com/workers/framework-guides/web-apps/nextjs)
   recommends vinext as the default Next.js runtime on Workers. Migrating
   runtimes is a strategic decision for the owner at the Next 16 / G2
   milestone; OpenNext remains a fully supported path and the repo's engine
   is already OpenNext-shaped.

## Consequences

- Builds fail loudly if `next` drifts outside the adapter's peer range
  instead of silently continuing.
- `next` and `@opennextjs/cloudflare` must be upgraded together from now on
  (peer range check; `npm ls` or the release preflight surfaces mismatches).
- Every Next.js security patch raises the supported floor → periodic patch
  bumps are expected maintenance (Next majors are supported ~2 years).
- When Next 16 is adopted later, re-evaluate vinext vs OpenNext in a new ADR.
