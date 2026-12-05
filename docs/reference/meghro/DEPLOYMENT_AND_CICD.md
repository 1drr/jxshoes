# Deployment, Edge Infrastructure & CI/CD Pipeline

This guide covers the deployment architecture, Cloudflare Workers configuration, DNS setup, and the automated GitHub Actions CI/CD pipeline for MEGHRO.

---

## 1. Cloudflare Workers Edge Infrastructure

The production application runs on Cloudflare's serverless V8 isolate runtime rather than traditional Node.js containers:

- **Adapter:** `@opennextjs/cloudflare`
- **Configuration:** [wrangler.jsonc](file:///d:/Meghro/wrangler.jsonc) and [open-next.config.ts](file:///d:/Meghro/open-next.config.ts)
- **Domain Routing:**
  - `meghro.com` (Apex domain bound as custom domain)
  - `www.meghro.com` (Subdomain bound as custom domain)
  - Edge SSL: Full (Strict) with automated SSL certificate provisioning.

### 1.1 Local Build & Deploy Commands
```bash
# Compile OpenNext bundle (.open-next/worker.js and static assets)
npm run build:worker

# Deploy to Cloudflare Workers
npm run deploy:worker
```

---

## 2. GitHub Actions CI/CD Pipeline

The repository features an enterprise-grade multi-stage pipeline:

```mermaid
flowchart TD
    subgraph CI["CI Quality Gate (.github/workflows/ci.yml)"]
        PR[Pull Request / Feature Push] --> Q1[Job: Code Quality - ESLint & Strict TSC]
        Q1 --> Q2[Job: Build Verification - Next.js & OpenNext Bundle]
    end

    subgraph CD["CD Production Pipeline (.github/workflows/deploy.yml)"]
        Main[Push to main] --> V1[Job: Pre-Deploy Validation]
        V1 --> D1[Job: Build & Deploy to Cloudflare Workers]
        D1 --> H1[Job: Post-Deploy Smoke Test & Health Check]
        H1 --> S1[Job: Markdown Deployment Summary]
    end
```

### 2.1 Quality Gate (`.github/workflows/ci.yml`)
- **Triggers:** Pull Requests to `main`, or pushes to any feature branch.
- **Job 1 (Code Quality):** Runs clean `npm ci`, full ESLint validation, and strict `tsc --noEmit`.
- **Job 2 (Build Verification):** Validates that both standard Next.js and `@opennextjs/cloudflare` worker bundles compile with zero errors.

### 2.2 Continuous Deployment (`.github/workflows/deploy.yml`)
- **Trigger:** Merged pushes to `main`.
- **Concurrency Control:** `group: production-deployment`, `cancel-in-progress: false` ensures sequential, zero-collision releases.
- **Job 1 (Pre-Deploy Check):** Enforces linting and type-safety gates.
- **Job 2 (Cloudflare Deploy):** Uses official GitHub Environment `production`, builds OpenNext bundle, and deploys Worker + Assets with Wrangler.
- **Job 3 (Smoke Test & Healthcheck):** Performs live HTTP curl checks against `https://meghro.com` and `https://meghro.com/sitemap.xml` to verify zero runtime regressions.
- **Job 4 (Deployment Summary):** Publishes a rich GitHub Actions Step Summary table with commit SHA, timestamp, and live links.

---

## 3. Required GitHub Repository Secrets

To enable automated CI/CD deployment, configure the following secrets in your GitHub repository (**Settings ➔ Secrets and variables ➔ Actions**):

| Secret Name | Value Description | Example / Source |
| :--- | :--- | :--- |
| `CLOUDFLARE_API_TOKEN` | Cloudflare Account API Token | `cfat_...` (Must have Workers Scripts: Edit, Workers Routes: Edit) |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare Account ID | `<cloudflare-account-id>` |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Project URL | `https://<project-ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Legacy/Publishable Anon Key | `eyJhbGciOiJIUzI1Ni...` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Service Role Secret Key | `eyJhbGciOiJIUzI1Ni...` |

---

## 4. DNS & Domain Configuration (Spaceship ➔ Cloudflare)

The domain `meghro.com` is registered on **Spaceship** and managed via **Cloudflare DNS**:

1. **Nameserver Delegation (on Spaceship):**
   - Nameserver 1: `sullivan.ns.cloudflare.com`
   - Nameserver 2: `vivienne.ns.cloudflare.com`
2. **DNSSEC Requirement:**
   - When switching nameservers from Spaceship's internal DNS to Cloudflare, the old DS record (`KeyTag: <old-ds-keytag>`) on Spaceship must be turned **OFF** in Spaceship Advanced DNS to prevent `SERVFAIL` resolution errors.
3. **Proxied Worker Records (Cloudflare Zone `<cloudflare-zone-id>`):**
   - `meghro.com` ➔ `AAAA 100::` (Proxied to Worker `meghro`)
   - `www.meghro.com` ➔ `AAAA 100::` (Proxied to Worker `meghro`)

---

## 5. Rollback & Disaster Recovery Procedures

1. **Instant Cloudflare Rollback:**
   In case of a faulty release, roll back instantaneously via Cloudflare Dashboard (**Workers & Pages ➔ meghro ➔ Deployments**) by clicking **"Rollback to this version"** on any prior stable version ID.
2. **Local Rollback:**
   ```bash
   git revert HEAD
   git push origin main
   ```
   The CI/CD pipeline will automatically detect the push, rebuild, and re-deploy the working state.
