# MEGHRO (মেঘরো) — Everyday Comfort Clothing

> **"Wear the Calm"** — Premium 100% combed cotton basics engineered for Dhaka days and tropical urban living.  
> **Official Storefront:** [https://meghro.com](https://meghro.com) & [https://www.meghro.com](https://www.meghro.com)

---

[![Next.js 15](https://img.shields.io/badge/Next.js-15.5.28-black?style=flat-square&logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x_Strict-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-38bdf8?style=flat-square&logo=tailwind-css)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_17-3ecf8e?style=flat-square&logo=supabase)](https://supabase.com/)
[![Cloudflare Workers](https://img.shields.io/badge/Deploy-Cloudflare_Workers-f38020?style=flat-square&logo=cloudflare)](https://workers.cloudflare.com/)
[![Bun](https://img.shields.io/badge/Runtime-Bun_1.3-fbf0df?style=flat-square&logo=bun)](https://bun.sh/)
[![License](https://img.shields.io/badge/License-Proprietary-red?style=flat-square)](#-license)

---

## 📖 Overview

**MEGHRO (মেঘরো)** is a modern direct-to-consumer (D2C) lifestyle apparel brand based in Dhaka, Bangladesh. We craft timeless, breathable cotton clothing tailored for everyday comfort — including crewneck t-shirts, luxury pique polos, vintage-wash henleys, and relaxed streetwear.

The web platform is an enterprise-grade, high-performance e-commerce engine built with **Next.js 15 App Router**, **TypeScript**, **Tailwind CSS v4**, and **Supabase (PostgreSQL 17)**. It is deployed globally on the **Cloudflare Edge** using `@opennextjs/cloudflare` for lightning-fast page delivery, zero cold starts, and seamless shopping across all 64 districts of Bangladesh.

---

## 🌐 Live Store Domains

- **Production Apex:** [https://meghro.com](https://meghro.com)
- **Production Subdomain:** [https://www.meghro.com](https://www.meghro.com)
- **Machine-Readable Sitemap:** [https://meghro.com/sitemap.xml](https://meghro.com/sitemap.xml)
- **Visual HTML Directory:** [https://meghro.com/sitemap](https://meghro.com/sitemap)

---

## ⚡ What We Have Built & Key Features

### 1. 🛍️ Full Product Catalog (120 Live Products)
- **20 Products per Category:** Full collections seeded and active across 6 major categories:
  - 👔 **Men** (`/shop?category=men`) — Oxford shirts, casual overshirts, classic crewnecks, and luxury slub tees.
  - 👗 **Women** (`/shop?category=women`) — Boxy tees, breezy linen blouses, ribbed tops, and relaxed tunics.
  - 🛹 **Unisex** (`/shop?category=unisex`) — Streetwear, heavy drop-shoulder tees, acid-wash, and oversized basics.
  - 👕 **Polo** (`/shop?category=polo`) — Classic pique, performance knit, tipped collar, and mercerized luxury polos.
  - 🪡 **Henley** (`/shop?category=henley`) — Waffle-knit, slub cotton, coconut button, and thermal 3-button henleys.
  - 🏷️ **T-Shirts** (`/shop?category=t-shirts`) — Supima cotton basics, bio-soft athletic tees, and heavyweight jerseys.
- **Curated Category-Relevant Imagery:** Each product features **2 unique, high-resolution fashion shots** (Front View + Secondary/Detail Shot) with zero image repetition across products.
- **Color & Size Variant Matrices:** Every product offers real-time selectable colors and sizes (`S`, `M`, `L`, `XL`, `XXL`).
- **Dynamic Customer Reviews:** Product description parser dynamically extracts verified star ratings, customer feedback quotes, and reviewer names on Product Detail Pages (`/product/[slug]`).

### 2. 🤖 AI Style Finder (`/style-finder`)
- Interactive AI shopping assistant that personalizes recommendations based on:
  - Gender preference (`Men`, `Women`, `Unisex`)
  - Target occasion (`Casual`, `Work & Formal`, `Streetwear`, `Summer & Loungewear`)
  - Preferred fit (`Slim`, `Regular`, `Oversized`)
  - Price budget in Bangladeshi Taka (৳ BDT)
- **Anti-Hallucination Re-Filtering:** The server re-filters AI selections against active, in-stock, and in-size catalog inventory so shoppers are only shown items ready for immediate delivery.

### 3. 👥 Realtime Shopper Presence
- Live shopper indicator on the storefront using **Supabase Realtime Presence**.
- Deduplicated by browser identity with cleanup on tab close or visibility change to ensure authentic visitor counts without fake counters.

### 4. 🛒 Frictionless Checkout & Transaction Security
- **Guest Checkout:** Buy without mandatory account creation or password friction.
- **Server-Side Price Validation:** Guest checkout is executed via the `place_order_with_email` PostgreSQL security definer RPC. Prices, discounts, and delivery charges are re-calculated on the server to prevent client-side price tampering.
- **Automated Delivery Calculation:** Standard flat rates of ৳60 within Dhaka and ৳120 across all 64 districts.
- **Transactional Stock Reservation:** Inventory is reserved automatically upon order placement via database triggers and restored if an order is cancelled.

### 5. 📱 Manual bKash Delivery Verification Workflow
- **Two-Step Payment Model:** Customers pay a nominal advance delivery fee via bKash to confirm the order, eliminating fictitious orders.
- **Dedicated Payment Page:** Customers submit their bKash sender number at `/pay/[number]`.
- **Cash on Delivery (COD) Balance:** The remaining clothing balance is collected by the courier upon parcel delivery.
- **Automated Order Confirmation:** SMS and email receipts dispatched upon verification.

### 6. 🔍 Order Tracking Portal (`/track-order`)
- Customers track live status by entering their Order Number and matching Phone Number.
- Utilizes the restricted `track_order` RPC, ensuring private order rows and customer lists are never exposed publicly.

### 7. 🛡️ Comprehensive Admin Operations Hub (`/admin`)
- **Role-Based Security:** Admin access verified through the `has_role` RPC in PostgreSQL Row Level Security (RLS).
- **Dashboard Analytics (`/admin/analytics`):** Real-time revenue, order counts, average order value (AOV), and conversion statistics.
- **Product Management (`/admin/products`):** Full CRUD interface to add, edit, hide/unhide, update prices, adjust inventory, and upload photos.
- **Order Pipeline (`/admin/orders`):** Filter and manage orders through status states: `Pending`, `Confirmed`, `Shipped`, `Delivered`, `Cancelled`.
- **Printable Invoices (`/admin/orders/invoice`):** One-click branded invoices ready for packaging slips and delivery attachments.
- **Payment Verification (`/admin/payments`):** Inspect bKash transaction numbers, approve delivery advances, and trigger confirmation notifications.
- **Courier & Dispatch Queue (`/admin/dispatch` & `/admin/courier`):** Streamlined parcel packing and handover pipeline for Steadfast and Pathao courier networks.
- **Media Management (`/admin/media`):** Private storage bucket management with 10-year signed URLs.
- **Store Settings (`/admin/settings`):** Live configuration of delivery fees, official bKash merchant number, and Meta Pixel ID.

### 8. 📜 Complete Legal, Trust & Support Suite
- **Privacy Policy ([`/privacy`](https://meghro.com/privacy)):** Complete disclosure of data collection, zero-spam guarantee, strict cloud security, and Meta Pixel usage.
- **Terms of Service ([`/terms`](https://meghro.com/terms)):** Comprehensive sales agreement, Bangladesh digital commerce compliance, delivery terms, and Dhaka court jurisdiction.
- **Cookie Policy ([`/cookies`](https://meghro.com/cookies)):** Itemized breakdown of cookies and local storage tokens (`meghro_cart`, `meghro_cookie_consent`, `sidebar_state`, `sb-auth-token`, `_fbp`), retention periods, and browser removal guides.
- **Interactive Cookie Consent Banner:** Built-in floating consent banner on [`StoreLayout`](./src/components/store/StoreLayout.tsx) with persistent choice memory.
- **Visual HTML Sitemap ([`/sitemap`](https://meghro.com/sitemap)):** Organized, mobile-friendly directory categorizing apparel collections, shopping tools, support desks, and legal policies.
- **XML Sitemap ([`/sitemap.xml`](https://meghro.com/sitemap.xml)):** Dynamic search crawler index including static routes and paginated product slugs.
- **Support & Informational Hubs:**
  - About Us ([`/about`](https://meghro.com/about)) — The craftsmanship, Dhaka roots, and fabric philosophy behind MEGHRO.
  - FAQ ([`/faq`](https://meghro.com/faq)) — Answers on sizing, payments, bKash, delivery times, and returns.
  - Customer Care ([`/contact`](https://meghro.com/contact)) — Phone, email, and studio address.
  - Sizing Chart ([`/size-guide`](https://meghro.com/size-guide)) — Detailed chest and length measurements for Asian fits.
  - Shipping & Logistics ([`/shipping`](https://meghro.com/shipping)) — Delivery SLAs across Dhaka and 64 districts.
  - Returns & Exchange ([`/returns`](https://meghro.com/returns)) — 3-day hassle-free size exchange policy.

---

## 🛠️ Architecture & Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Framework** | [Next.js 15.5](https://nextjs.org/) (App Router) | Server-Side Rendering (SSR), Static Generation (SSG), Route Handlers |
| **Language** | [TypeScript 5](https://www.typescriptlang.org/) | Strict end-to-end type safety |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com/) | Modern CSS engine with fluid typography and OKLCH color spaces |
| **UI Components** | [Radix UI](https://www.radix-ui.com/) + [Lucide Icons](https://lucide.dev/) | Accessible, headless UI primitives and iconography |
| **Database** | [Supabase](https://supabase.com/) (PostgreSQL 17) | Relational database, Row Level Security (RLS), Triggers, RPCs |
| **Authentication** | Supabase Auth | Secure session tokens and role-based admin access |
| **Storage** | Supabase Storage | Private media bucket with signed URLs for product photography |
| **Realtime** | Supabase Realtime Presence | Live active shopper counter |
| **Server Engine** | [Cloudflare Workers](https://workers.cloudflare.com/) | Global serverless edge runtime via `@opennextjs/cloudflare` |
| **Runtime & Tooling** | [Bun](https://bun.sh/) & [Node.js 20](https://nodejs.org/) | Fast package management, scripts, and build execution |
| **CI/CD** | [GitHub Actions](https://github.com/features/actions) | Automated linting, typecheck, worker build, and production smoke tests |

---

## 🎨 Design Philosophy & OKLCH Theme

MEGHRO employs a **minimalist, Scandinavian-editorial aesthetic** crafted specifically for high conversion on mobile devices in Bangladesh:

- **Deep Teal** (`oklch(0.3 0.055 215)` / `#00333D`): Dominant brand color symbolizing quiet confidence and composure.
- **Icy Mint** (`oklch(0.985 0.025 195)` / `#E6FFFF`): Refreshing, cool accent representing breathability in tropical heat.
- **Sale Coral** (`oklch(0.6 0.2 30)`): High-contrast discount indicator and urgent stock badge.
- **Clean Canvas** (`oklch(0.995 0.003 200)`): Warm off-white background that lets clothing textures stand out.
- **Typography:**
  - **Headings & Display:** `Big Shoulders Display` — Bold, condensed, street-editorial character.
  - **Body & Interface:** `Manrope` — Highly legible modern geometric sans-serif for prices, specs, and descriptions.

---

## 📂 Project Structure

```text
meghro/
├── .github/
│   └── workflows/
│       ├── ci.yml                 # PR checks (lint + typecheck)
│       └── deploy.yml             # CD pipeline to Cloudflare Workers with smoke tests
├── public/
│   ├── images/                    # Local brand and category banners
│   ├── favicon.ico                # Store favicon
│   └── meghro-logo-wide.png       # High-resolution brand logo
├── scripts/
│   ├── seed-20-per-category.ts    # Database seeder for 120 products with sizes, colors & reviews
│   └── update-images.ts           # Unique category-relevant Pexels image assigner
├── src/
│   ├── app/                       # Next.js 15 App Router
│   │   ├── about/                 # About Us brand story
│   │   ├── admin/                 # Admin operations (products, orders, dispatch, analytics)
│   │   ├── api/                   # Backend API routes (order-email, sms, style-finder)
│   │   ├── auth/                  # Authentication entrypoint
│   │   ├── cart/                  # Shopping bag
│   │   ├── checkout/              # Fast guest checkout
│   │   ├── contact/               # Customer care desk
│   │   ├── cookies/               # Cookie Policy & local storage guide
│   │   ├── faq/                   # Frequently asked questions
│   │   ├── order-success/[number] # Post-checkout success screen
│   │   ├── pay/[number]/          # bKash delivery fee verification
│   │   ├── privacy/               # Privacy Policy
│   │   ├── product/[slug]/        # Product Detail Page (PDP) with reviews & zoom
│   │   ├── returns/               # 3-day exchange policy
│   │   ├── shipping/              # Shipping SLAs across Bangladesh
│   │   ├── shop/                  # Filterable catalog
│   │   ├── sitemap/               # Visual HTML Sitemap directory
│   │   ├── sitemap.ts             # Dynamic XML sitemap generator (/sitemap.xml)
│   │   ├── size-guide/            # Size specifications
│   │   ├── style-finder/          # AI Style Finder & recommendation tool
│   │   ├── terms/                 # Terms of Service
│   │   ├── track-order/           # Real-time parcel tracking
│   │   ├── layout.tsx             # Root layout with fonts, providers, and metadata
│   │   └── page.tsx               # Homepage lookbook & featured collections
│   ├── components/
│   │   ├── store/                 # Storefront components (SiteHeader, SiteFooter, CookieConsent)
│   │   └── ui/                    # Reusable Radix UI components (Button, Dialog, Sheet, Tabs)
│   ├── integrations/supabase/     # Supabase client, admin client, and generated database types
│   ├── lib/                       # Cart context, store queries, pixel helpers, inventory utils
│   └── styles.css                 # Global CSS & Tailwind theme configuration
├── open-next.config.ts            # OpenNext Cloudflare adapter configuration
├── wrangler.jsonc                 # Cloudflare Workers configuration & domain routing
├── next.config.ts                 # Next.js compiler settings
├── tsconfig.json                  # Strict TypeScript configuration
└── package.json                   # Project dependencies and operational scripts
```

---

## 🚀 Local Development Setup

### 1. Prerequisites
- **Node.js**: `v20.x` or later (or [Bun](https://bun.sh/) `v1.2+`)
- **Git**

### 2. Clone & Install
```bash
git clone https://github.com/abumdselim/meghro.git
cd meghro
bun install # or npm install
```

### 3. Environment Variables
Create a `.env.local` file in the root directory:
```env
NEXT_PUBLIC_SUPABASE_URL=https://<legacy-project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

### 4. Run Locally
```bash
bun run dev # or npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

### 5. Typecheck & Lint
```bash
npx tsc --noEmit
npm run lint
```

---

## 🌐 Cloudflare Edge Deployment

The production application is compiled into an optimized Cloudflare Worker bundle using OpenNext:

### 1. Local Worker Build
```bash
bun run build:worker
```

### 2. Automated GitHub Actions CD
Pushing to the `main` branch automatically triggers the CD pipeline (`.github/workflows/deploy.yml`):
1. **Pre-Deploy Validation:** Runs ESLint and strict TypeScript checks on Ubuntu.
2. **Bundle Compilation:** Executes `npm run build:worker` to produce `.open-next/worker.js`.
3. **Cloudflare Deploy:** Uploads assets and the worker script to Cloudflare.
4. **Smoke Test:** Performs HTTP status verification on `https://meghro.com` and `https://meghro.com/sitemap.xml`.

---

## 🔒 Security & Rules Compliance (AGENTS.md)

1. **Guest Checkout Security:** All orders go through the `place_order_with_email` PostgreSQL function (`SECURITY DEFINER`). Prices and delivery fees are calculated strictly on the server; client-submitted totals are ignored.
2. **Access Control:** Administrative capabilities are governed by the `has_role(auth.uid(), 'admin')` PostgreSQL function inside Row Level Security (RLS).
3. **Storage Isolation:** Product image uploads reside in a private bucket; uploads generate and store 10-year signed URLs in `products.images`.
4. **Narrow Public RPCs:** Settings, courier information, and sensitive phone numbers are protected. Shoppers only access necessary fields via narrow RPCs (`public_store_settings`, `delivery_payment_info`, `track_order`).
5. **Inventory Integrity:** Stock is reserved transactionally by order-item triggers on checkout and restored upon cancellation.

---

## 📄 License

Private & Proprietary — **MEGHRO**. All rights reserved.
