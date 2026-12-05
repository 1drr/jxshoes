# System Architecture & Technical Specifications

This document outlines the architecture, component interaction, and design patterns utilized in the MEGHRO full-stack e-commerce platform.

---

## 1. High-Level System Overview

MEGHRO operates on a modern, decoupled serverless architecture utilizing Next.js 15 App Router running on Cloudflare Workers edge nodes, coupled with a PostgreSQL database managed on Supabase.

```mermaid
flowchart TD
    Client["Shopper Browser / Mobile Device"]
    CFEdge["Cloudflare Edge Network (meghro.com)"]
    Worker["Next.js Serverless Engine (OpenNext / Cloudflare Workers)"]
    Assets["Cloudflare Static Assets (Images, Bundles)"]
    SupabaseDB[("Supabase PostgreSQL 17 (Database & RLS)")]
    Realtime["Supabase Realtime (Presence & Live Counts)"]
    EmailSMS["External Services (Resend Email, SMS Gateway)"]

    Client -->|HTTPS / TLS 1.3| CFEdge
    CFEdge -->|Static Files| Assets
    CFEdge -->|SSR / API Routes| Worker
    Worker -->|Server Definer RPCs & REST| SupabaseDB
    Client -->|WebSocket| Realtime
    Worker -->|Transactional Triggers| EmailSMS
```

---

## 2. Technology Stack & Decision Rationale

### 2.1 Next.js 15 (App Router)
- **Why App Router?** Server-driven layout hierarchy, React 19 streaming, zero-bundle-size React Server Components (RSC), and edge-compatible Route Handlers (`src/app/api/*`).
- **Data Fetching:** Hybrid approach combining Server-Side Rendering (SSR) for SEO-critical routes (sitemaps, product metadata) and `@tanstack/react-query` on client-interactive views (catalog filtering, cart updates, tracking status) to avoid re-rendering entire layout trees.

### 2.2 OpenNext for Cloudflare (`@opennextjs/cloudflare`)
- **Edge Deployment:** Compiles Next.js build output into standard Cloudflare Worker format (`.open-next/worker.js`) and static assets (`.open-next/assets/`).
- **Sub-30ms Global Latency:** Eliminates cold starts with instantaneous global distribution across 300+ Cloudflare edge cities.
- **Node.js Compatibility:** Employs `nodejs_compat` v2 flag for Node APIs required by template rendering and cryptographic hashing.

### 2.3 Supabase PostgreSQL
- **Security Definer Functions:** Protects revenue and inventory integrity by running sensitive business calculations (pricing, delivery rates, stock decrement) inside Postgres transactions.
- **Row-Level Security (RLS):** Prevents unauthorized direct client table manipulation; orders, settings, and inventory cannot be overwritten by client-side queries.
- **Realtime Presence:** Deduplicates shopper sessions in browser memory and broadcasts active counts without database write overhead.

---

## 3. Directory Layout & Module Responsibilities

```text
src/
├── app/                              # Next.js App Router (pages and API endpoints)
│   ├── layout.tsx                    # Root layout: fonts, providers, global styles
│   ├── page.tsx                      # Brand landing page (Hero, categories, bestsellers)
│   ├── shop/                         # Shop catalog (facets: category, size, price, sort)
│   ├── product/[slug]/               # PDP (photo zoom, size selector, size chart)
│   ├── cart/                         # Cart management & subtotal calculations
│   ├── checkout/                     # Guest checkout form (Dhaka inside/outside selection)
│   ├── pay/[number]/                 # bKash payment submission form
│   ├── order-success/[number]/       # Post-order confirmation & invoice summary
│   ├── track-order/                  # Public tracking by order number + customer phone
│   ├── style-finder/                 # AI stylist assistant interface
│   ├── about/, contact/, faq/        # Static brand information & policies
│   ├── admin/                        # Protected administrative dashboard
│   │   ├── layout.tsx                # Role-check gatekeeper using has_role('admin')
│   │   ├── page.tsx                  # Sales metrics, daily order stats
│   │   ├── orders/                   # Order status manager & bKash confirmation
│   │   ├── products/                 # Inventory & product CRUD
│   │   ├── dispatch/                 # Order packaging & courier handover list
│   │   ├── categories/               # Catalog category organizer
│   │   └── settings/                 # Delivery charges, bKash number, Meta Pixel ID
│   ├── api/                          # Route handlers (order-email, sms, style-finder)
│   ├── sitemap.ts                    # Dynamic XML sitemap generator
│   └── robots.ts                     # Search engine crawler policies
├── components/
│   ├── store/                        # Domain-specific components (SiteHeader, SiteFooter, ProductPhoto)
│   ├── ui/                           # Primitive UI components (Dialog, Button, Sheet, Dropdown)
│   └── providers.tsx                 # Client providers wrapper (QueryClient, CartProvider, Sonner)
├── integrations/
│   └── supabase/                     # Supabase client, server-safe client, and types
├── lib/
│   ├── cart.tsx                      # Persistent cart state & reducer
│   ├── store.ts                      # React Query keys & client-side calculations
│   ├── admin.ts                      # Administrative data fetching & mutation wrappers
│   ├── meta-pixel.ts                 # Meta Pixel event dispatcher (ViewContent, AddToCart)
│   └── email-templates/              # React-Email templates for order placement
└── styles.css                        # Tailwind CSS v4 directives & OKLCH color definitions
```

---

## 4. Cross-Cutting Concerns

### 4.1 Error Handling & Logging
- Client errors trigger user-friendly notifications via `Sonner` toasts.
- Critical server-side errors are caught by Route Handler wrappers and logged with context tokens.

### 4.2 State Management
- **Cart State:** Stored in `localStorage` under `meghro-cart-v1` with runtime schema validation.
- **Server Cache:** Managed via TanStack Query with deterministic cache keys (`['products']`, `['product', slug]`, `['categories']`).

### 4.3 SEO & Discoverability
- Automatic dynamic sitemap (`/sitemap.xml`) queries active products and formats standard XML with `<loc>` and `<lastmod>`.
- OpenGraph and Twitter card metadata embedded in root layout with fallback social sharing images.
