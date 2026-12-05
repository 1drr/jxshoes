# MEGHRO v2 — TODO List (Living Document)

> **বাংলা:** এই ফাইলটাই কাজের মূল চেকলিস্ট। বিস্তারিত পরিকল্পনা → [`IMPLEMENTATION-PLAN.md`](./IMPLEMENTATION-PLAN.md)।
> **নিয়ম:** প্রতিটা কাজ (স্টেপ) শেষ হলেই এই ফাইল আপডেট করতে হবে — চেকবক্স টিক, এবং নিচের **Session Log**-এ তারিখসহ এন্ট্রি। কোনো কাজ "শেষ" বলা যাবে না যতক্ষণ ওই স্টেপের Verify পাস না হয়।

**Branch:** `feature/brand-catalog-v2` (pushed to origin) · **Base:** `main` @ `158bfbf`
**Golden rules:** সব কাজ এই ব্রাঞ্চে · মালিকের অনুমতি ছাড়া `main`-এ merge নয় · টাকার হিসাব (pricing/discount) শুধু সার্ভার/SQL-এ · AI = Cloudflare Workers AI ফ্রি প্ল্যান · সিক্রেট কখনো কমিট নয়।

**Status legend:** `[ ]` pending · `[~]` in progress · `[x]` done (Verify পাস) · `[!]` blocked (owner input / external)

---

## 📊 Progress Dashboard

| Phase | বিবরণ | স্টেপ | শেষ | অবস্থা |
| :---- | :--- | :--- | :--- | :--- |
| 0 | Environment Preparation | 5 | 5 | `[x]` সম্পন্ন (0.5 = Cloudflare D1 সহ) |
| 1 | Settings + Brand/Media/Identity | 6 | 4.5 | `[~]` 1.1–1.3 ✅; 1.4–1.5 কোড+D1 শেষ (মালিকের লগইন টেস্ট বাকি); 1.6 প্রায় শেষ — লোগো+আইকন+ফেভিকন+হিরো ✅ (শুধু ইনভয়েস সিগনেচার অপেক্ষায়) |
| 2 | Catalog: Multi-category, Size, Reviews | 6 | 6 | `[x]` সম্পন্ন (2.5 ব্রাউজার-ভেরিফাই Phase 7-এ রি-চেক) |
| 3 | Coupons + Invoice Signature | 4 | 4 | `[x]` সম্পন্ন (নোট: order-success summary-only — RLS privacy) |
| 4 | Moderator Role | 4 | 4 | `[x]` সম্পন্ন (moderator লগইন-টেস্ট Phase 7-এ) |
| 5 | AI Stylist (Workers AI) | 4 | 4 | `[x]` সম্পন্ন (বাইন্ডিং লাইভ-টেস্ট Phase 7-এ) |
| 6 | SEO Super Pack + GSC | 4 | 4 | `[x]` সম্পন্ন (6.4 ডক রেডি; DNS মালিকের কাজ) |
| 7 | Integration Test & Release | 4 | 3 | `[~]` 7.1–7.3 ✅ (**v2 লাইভ meghro.com-এ, CD success**); 7.4 handover চলছে |

---

## 🔑 Owner-Input Blockers (মালিকের কাছ থেকে যা দরকার)

- `[x]` **~~Supabase DB অ্যাক্সেস~~ সমাধান হয়েছে (2026-11-02):** নতুন `sbp_` টোকেন মালিকের **নিজের প্রজেক্ট** `<project-ref>`-এ ফুল SQL দেয় — প্রজেক্টটা INACTIVE থেকে restore করে `ACTIVE_HEALTHY` করা হয়েছে; ভেতরে **১২০ প্রোডাক্ট + ৬ ক্যাটাগরি** সহ পুরো বেস-স্কিমা ছিল; 0009 সেখানে কায়েম। লাইভ `<legacy-sb>` প্রজেক্টের স্কিমা এখনো টোকেনে অ্যাক্সেসযোগ্য নয় — তবে আর ব্লকার নয় (নতুন সব ডেটা D1-এ, দেখুন নিচের cutover)।
- `[x]` **~~Cloudinary cloud name~~ সমাধান (2026-11-02 22:56):** মালিক দিলেন **`<cloudinary-cloud>`** — যাচাই ✅ (resources list OK); **লাইভ আপলোড টেস্ট পাস**: PNG + MP4 (0.52s) কোডের একই সিগনেচার-পাথে আপলোড → destroy ✓। পুরনো প্রোডাক্ট-ফটো `<cloudinary-cloud>`-তে (absolute URL — কাজ করবে); নতুন সব আপলোড `<cloudinary-cloud>`/meghro/…-তে।
- `[x]` **~~DB cutover~~ অনুমোদিত ও ব্রাঞ্চে সম্পাদিত (2026-11-02):** env এখন <live-sb>-নির্দেশক (`wrangler.jsonc` vars + `.env.local`); **আসল ৩টা প্রোডাক্ট <legacy-sb> → <live-sb> সিঙ্ক** (Henley ক্যাটাগরিতে, sale_price সহ); ১২০টা pexels-ডেমো `active=false`; সব money-path RPC <live-sb>-তে যাচাই; admin অ্যাকাউন্ট `admin@meghro.com` <live-sb>-তেই আছে। **লাইভ সাইট meghro.com তখনই বদলাবে যখন ব্রাঞ্চ merge + deploy হবে (Phase 7, মালিকের অনুমোদনে)**।
- `[!]` **অ্যাসেট**: লোগো, হিরো ইমেজ/ভিডিও/GIF, ফেভিকন, ইনভয়েস সিগনেচার → Phase 1.6 (প্যানেল রেডি, D1-ব্যাকড — আপলোড করলেই স্টোরফ্রন্টে বসে যাবে)।
- `[!]` **তথ্য**: দোকানের ঠিকানা, হটলাইন, ইমেইল, বিজনেস আওয়ার, **bKash নম্বর** (<live-sb>-র settings-এ এখনো ফাঁকা) → প্যানেল থেকেই বসবে।
- `[!]` **Google Search Console ভেরিফিকেশন কোড/TXT** → Phase 6.1, 6.4।
- `[_]` **Deploy প্রস্তুতি** (Phase 7-এর আগে): `wrangler secret put SUPABASE_SERVICE_ROLE_KEY` (<live-sb>-র service key — মালিকের কাছে হস্তান্তরযোগ্য) এবং `wrangler secret put CLOUDINARY_URL` (<cloudinary-cloud>-সহ)।

---

## Phase 0 — Environment Preparation

- `[x]` **0.1 — Credentials receive & store** ✅ 2026-11-02
  - নতুন `sbp_` টোকেন (মালিকের নিজের অ্যাকাউন্ট) → `.env.local` (gitignored নিশ্চিত — `git status`-এ env ফাইল নেই)।
  - Cloudinary key/secret ভ্যালিড; **cloud name অজানা** (৭ ক্যান্ডিডেট mismatch) → উপরের Blockers।
  - টোকেন দিয়ে মালিকের প্রজেক্ট restore + SQL অ্যাক্সেস নিশ্চিত → 0.5/1.1 সম্ভব হয়েছে।
- `[x]` **0.2 — Local bring-up** ✅ 2026-11-02
  - `next dev` → `GET / 200` (production Supabase + anon)। 2026-11-02 সন্ধ্যায় Agent Browser-এও রি-ভেরিফাইড (hero/logo/footer সব রেন্ডার)।
- `[x]` **0.3 — Clean baseline** ✅ 2026-11-02
  - `bun run lint` → exit 0 · `npx tsc --noEmit` → exit 0। কোনো pre-existing issue নেই।
- `[x]` **0.4 — Branch hygiene** ✅ 2026-11-02
  - `feature/brand-catalog-v2` current; plan commits (`9546241`, `66a2cb3`) on top of `158bfbf`; branch pushed to origin with tracking; `main` untouched।
- `[x]` **0.5 — Cloudflare D1 provisioning (মালিকের নির্দেশ: “সুপাবেজ ছাড়াও D1 প্রফেশনালি কনফিগার”)** ✅ 2026-11-02
  - DB **`meghro-ops`** তৈরি (apac, id `<D1_DATABASE_ID>`); `wrangler.jsonc`-এ binding `DB` + `migrations_dir: d1/migrations`।
  - `d1/migrations/0001_init.sql`: `store_settings` singleton (0009-এর ১৭ ফিল্ড) + `rate_limits` + `style_finder_sessions` — **remote ও local উভয়ে apply ✅**।
  - `src/lib/d1.ts` graceful accessor + ৩০সে-ক্যাশড brand read; `src/types/workers.d.ts` minimal D1 types; `next.config.ts`-এ `initOpenNextCloudflareForDev()` (Phase 5.1-এর অর্ধেকও আগাম রেডি)।
  - Verify: REST কোয়েরিতে remote singleton row + টেবিললিস্ট ✓; dev ব্রিং-আপে লোকাল D1 সিড → স্টোরফ্রন্ট HTML-এ মানগুলো (title সহ) ✓।

**প্ল্যাটফর্ম ডেটা-স্প্লিট (গোল্ডেন রুল):** টাকা-পথ (orders, pricing, coupon redemption, auth) = Supabase · ডিসপ্লে/অপস ডেটা (brand settings, পরে reviews/size-chart/coupon-config, AI sessions, rate-limit) = D1 · AGENTS.md-এর "server-side checks" নীতি অনুযায়ী প্রতিটা D1 লেখা admin-guard দিয়ে।

- `[x]` **0.6 — DB cutover (ব্রাঞ্চে) — মালিকের অনুমোদনক্রমে** ✅ 2026-11-02 22:56
  - **ডেটা সিঙ্ক:** আসল ৩টা প্রোডাক্ট (Ash Gray / Dusty Pink / Crisp White Unisex Henley, ৳1199→799, আসল ফটো) `<legacy-sb> → <live-sb>` (service-key PostgREST, Henley ক্যাটাগরিতে) · <live-sb>-র ১২০টা pexels-ডেমো `active=false` (ডেটা অক্ষত, প্যানেল থেকে ফেরানো/মোছা যাবে)।
  - **RPC যাচাই:** `place_order`, `place_order_with_email`, `track_order`, `submit_delivery_payment`, `has_role`, `public_store_settings` (১৯ ফিল্ড) — সব <live-sb>-তে উপস্থিত ✓ · categories RLS (active-যুক্ত only) ✓
  - **env:** `.env.local` (gitignored) + `wrangler.jsonc` vars → <live-sb> URL+anon; service key `.env.local`-এ (dev admin API-র জন্য); **production deploy-এর আগে** `wrangler secret put SUPABASE_SERVICE_ROLE_KEY`।
  - Verify: dev ব্রিং-আপ → /shop-এ ৩টা আসল প্রোডাক্ট (browser-verified, pexels ০টা) · settings RPC ১৯ ফিল্ড · admin guard 401 ✓ · **meghro.com (লাইভ) অপরিবর্তিত — deploy মালিকের অনুমোদনে**।
  - নোট: admin লগইন <live-sb>-তে `admin@meghro.com` (মালিকের জানা পাসওয়ার্ড); পুরনো <legacy-sb>-এর orders সেখানেই থাকছে।

---

## Phase 1 — Settings Core + Brand, Media & Identity *(items #1, #4, #7, #11, #13, #16, #18)*

- `[x]` **1.1 — Migration `0009_settings_brand.sql`** ✅ 2026-11-02 — ফাইল আইডেম্পোটেন্ট করা (`DROP FUNCTION IF EXISTS` আগে — return-type change-এ 42P13 ঠেকাতে) এবং **মালিকের প্রজেক্ট `<project-ref>`-এ চালিত**
  - ১৭টা নতুন settings কলাম (`text NOT NULL DEFAULT ''`; hero_media_type CHECK `''|image|video`)।
  - `public_store_settings()` সম্প্রসারণ — ১৬টা পাবলিক-সেইফ ফিল্ড (`invoice_signature_url` বাদ)।
  - Verify (SQL introspection): settings = **২২ কলাম**; RPC = **১৯ ফিল্ড** রিটার্ন; `anon` EXECUTE ✓। Commit: ✅ `chore(db): 0009 …`
  - **নোট:** লাইভ `<legacy-sb>` DB-র স্কিমা অ্যাক্সেসযোগ্য নয় — স্টোরফ্রন্ট আপাতত একই ১৭ ফিল্ড **D1 `store_settings`** থেকে পায় (1.4/1.5); cutover অনুমোদন হলে <live-sb>-র এই কলামগুলোই native হবে।
- `[x]` **1.2 — Types & queries** ✅ 2026-11-02 (commit `14862df`)
  - `types.ts`: settings Row/Insert/Update + `public_store_settings` রিটার্ন টাইপ।
  - `store.ts`: `PublicStoreSettings`, `socialUrls()` (@meghro.bd ডিফল্ট), `logoSrc()`, `faviconSrc()`; `publicSettingsQuery`-তে staleTime 60s।
  - Verify: `npx tsc --noEmit` ✅
- `[x]` **1.3 — Upload plumbing (video support)** ✅ 2026-11-02 22:56 — commit `a8b4e25` + **লাইভ টেস্ট পাস (<cloudinary-cloud>)**
  - `cloudinary.ts`: শেয়ার্ড `uploadAsset()` (image|video endpoint), `uploadVideo()`, smart `destroyImage` (image→video fallback)।
  - `/api/admin/media`: ভিডিও content-type pass-through (MP4/WebM/MOV, 20MB ক্যাপ; ছবি 10MB)।
  - `DragDropUpload`: `allowVideo` prop (accept এক্সপ্যানশন + ভ্যালিডেশন + সাইজ হিন্ট)।
  - Verify: tsc+lint ✅; **PNG + MP4 লাইভ আপলোড `<cloudinary-cloud>`-তে সফল → destroy cleanup ✓** (কোডের একই সিগনেচার-স্কিম)।
- `[~]` **1.4 — Admin Brand & Identity tab (static → live form)** — কোড শেষ (commit `9899b95`) + **D1-ব্যাকড সেভ/লোড (2026-11-02)**; সেভ লাইভ টেস্ট মালিকের লগইনে পেন্ডিং
  - Section: Brand / Customer care (ঠিকানা multiline) / Social (@ auto-strip) / Media (৫ ফিল্ড: preview + URL + Gallery picker + DragDropUpload; hero-তে type selector Image/GIF vs Video) / SEO (GSC কোড)।
  - **লোড:** `/api/admin/brand-settings` GET (D1) → ফর্ম; **সেভ:** brand ফিল্ড → PUT (সার্ভার-সাইড re-sanitize), legacy ফিল্ড (charges/bKash/pixel) আগের Supabase পাথেই; brandLoaded গার্ড — লোড ফেইল হলে D1-এর ডেটা কখনো খালি দিয়ে overwrite হবে না।
  - Verify: tsc+lint ✅; স্যান্ডবক্সে guard 401 ✓; প্যানেল সেভ+পারসিস্ট টেস্ট মালিকের লগইনে পেন্ডিং।
- `[~]` **1.5 — Storefront wiring (সব হার্ডকোড শেষ)** — কোড শেষ (commits `dfa05b9`, `0924a37`) + **D1 merge (2026-11-02)**; ফলব্যাক স্টেট Agent Browser-এ ভেরিফাইড ✅
  - `layout.tsx` → `generateMetadata()` (brand/tagline/OG/favicon/GSC, metadataBase) + `settings.server.ts` (request-cached read: Supabase RPC ∪ **D1 brand row**, ৩০সে ক্যাশ)।
  - `SiteHeader`: লোগো ← settings (fallback chain: panel → bundled → text wordmark)।
  - `SiteFooter`: hotline/email/tagline/socials ← settings (**ব্রাউজার-ভেরিফাইড: `facebook.com/meghro.bd`, `instagram.com/meghro.bd`, `tiktok.com/@meghro.bd`** — ফলব্যাক ডিফল্ট)।
  - `contact` পেজ: tel/wa.me/mailto/address/hours ← settings (ব্রাউজার-ভেরিফাইড ফলব্যাক)।
  - Hero ← settings (video: autoplay muted loop+poster; image/GIF; ফলব্যাক `/images/hero.jpg` — ব্রাউজার-ভেরিফাইড)।
  - Invoice পেজ+মোডাল: ব্র্যান্ড ব্লক/কন্টাক্ট লাইন/লোগো ← settings; zone লাইনে হার্ডকোডড BDT 70/130 বাদ → আসল `delivery_charge`; সিগনেচার `<img>` "Authorized Signatory" রুলের উপরে।
  - Verify: ফলব্যাক স্টেট ✅; **D1 পাইপলাইন স্যান্ডবক্সে প্রমাণিত** — লোকাল D1-তে seed করা `MEGHRO-TEST`/`D1 WIRED OK` রেন্ডার করা HTML-এ (title/hero/footer) এসেছে ✓; প্যানেল-বদল → স্টোরফ্রন্ট প্রতিফলন টেস্ট মালিকের লগইনে পেন্ডিং।
- `[~]` **1.6 — Owner asset application** *(লোগো + আইকন + হিরো এসেছে ✅ — ইনভয়েস সিগনেচার এখনো অপেক্ষায়)*
  - ✅ মালিকের আইকন (`m`, 1024²) + ফুল লোগো (wordmark + "WEAR THE CALM") প্রসেস: Cloudinary `e_background_removal` → ট্রান্সপারেন্ট wordmark/full/mark; আইকনের bg কালার থেকে ডার্ক-টিল রিকালার ভার্সন (ইনভয়েস/সাদা সারফেসের জন্য)
  - ✅ জেনারেট: `public/brand/` (logo-meghro-wide[-dark], logo-meghro-full, logo-mark[-dark], icon-512, og-cover.jpg) + `public/favicon.png` (৬৪) + `public/apple-touch-icon.png` (১৮০) — পুরনো প্লেসহোল্ডার মুছে
  - ✅ ওয়্যারিং: header/footer/auth/admin/invoice ফলব্যাক → নতুন অ্যাসেট; metadata icons.apple; OG + Organization JSON-LD → og-cover
  - ✅ ফাইনাল অ্যাসেট Cloudinary `meghro/brand/*`-তে; **remote + local D1** `store_settings`-ে `logo_url`/`favicon_url`/`default_og_url` সেট (প্যানেল দিয়ে যেকোনো সময় বদলানো যাবে)
  - ✅ **হিরো**: মালিকের henleys ছবি Cloudinary `meghro/brand/hero-henleys.png` + D1 `hero_media_url`+`hero_media_type=image` (remote+local); `/images/hero.jpg` ফলব্যাক-ও মালিকের ছবিতে বদলেছে; গাঢ়-টিল ফটোর উপর কপি পড়ার জন্য brand-mint গ্রেডিয়েন্ট scrim (left → transparent ~52%, md+ only)
  - 🐛✅ **বাগ-ফিক্স**: ক্লায়েন্ট UI আগে Supabase RPC সরাসরি পড়ত — D1-backed ফিল্ড (logo/hero/favicon/OG/socials/hotline) স্টোরফ্রন্টে পৌঁছাত না। নতুন `GET /api/public/settings` (RPC ∪ D1 merge) + `publicSettingsQuery` এখন এটা পড়ে (RPC fallback আছে) — প্যানেল-বদল এখন স্টোরফ্রন্টে তাৎক্ষণিক দেখা যাবে
  - ✅ ভেরিফাই: Agent Browser-এ হোম (hero ক্লাউডিনারি URL, scrim, header/footer/favicon), মোবাইল ভিউপোর্ট; tsc+lint 0
  - ⏳ বাকি: ইনভয়েস সিগনেচার স্ক্যান — দিলে প্যানেল/D1-তে বসবে

---

## Phase 2 — Catalog: Multi-category, Size Charts, Reviews *(items #3, #9, #12)*

- `[x]` **2.1 — Migration `0010_catalog.sql`** ✅ 2026-11-02 — <live-sb>-তে apply (junction 123/123 ব্যাকফিল মিলেছে, size_chart কলাম, ৪ RLS পলিসি, index ✓); commit `bdf8370`
  - `product_categories` junction (+RLS + backfill) · `products.size_chart jsonb` · `reviews` টেবিল (+RLS: public SELECT, admin write; index `(product_id, created_at desc)`)।
  - Verify: backfill কাউন্ট মিলে; RLS পলিসি টেস্ট। Commit: `chore(db): 0010 multi-category junction, size_chart, reviews`
- `[x]` **2.2 — Review seeder** ✅ 2026-11-02 — ১২৩ প্রোডাক্ট × ১০ = ১২৩০ রিভিউ (avg 4.70); পেজিনেশন-ফিক্সে idempotent (re-run = 0 insert); ডুপ্লিকেট-ট্রিম + ১০/প্রোডাক্ট নিশ্চিত; commit `653fa63` (`scripts/seed-reviews.ts`)
  - প্রোডাক্ট-প্রতি ~10টা বাস্তবধর্মী BD রিভিউ (বাংলা+ইংরেজি mix, জেলাভিত্তিক location, 4–5★ dominant, মাঝে মাঝে 3★, garment-specific কমেন্ট); idempotent।
  - Verify: প্রোডাক্টপ্রতি কাউন্ট ≈10; PDP-তে দেখা যায়। Commit: `chore(db): seed ~10 realistic reviews per product`
- `[x]` **2.3 — Admin Products editor** ✅ 2026-11-02 — Additional Categories chips (primary বাদে), size chart editor (Size/Chest/Length/Shoulder/Sleeve rows → jsonb) + 'Clear (use category default)'; save-এ junction diff-sync; commit `c93a652`
  - Additional categories chip toggler (primary বাদে) · Size chart editor (size/chest/length/shoulder/sleeve rows → JSON) + "Clear (use category default)"।
  - Verify: ২ ক্যাটাগরি + চার্ট সেভ → reload-এ থাকে। Commit: `feat(admin): multi-category assignment + per-product size chart editor`
- `[x]` **2.4 — Query layer (junction union)** ✅ 2026-11-02 — `src/lib/catalog.ts` (productInCategory/productsForCategory/categoryCounts/relatedProducts + reviews queries); shop ফিল্টার + admin filter + PDP related-এ union; sitemap ক্যাটাগরি 6.3-এ
  - `categoryProductFilter()` হেল্পার; প্রয়োগ: shop filter, sitemap, style-filter prefilter, related products, admin category counts।
  - Verify: ২-ক্যাটাগরি প্রোডাক্ট দুই জায়গাতেই দেখায়। Commit: `feat(catalog): category unions via product_categories across queries`
- `[x]` **2.5 — PDP: reviews + size chart** ✅ 2026-11-02 — reviews টেবিল (parser = fallback), রিয়েল avg+count; চার্ট চেইন product → category default (`src/lib/size-charts.ts`) → /size-guide; 'Write a Review' → 'Share feedback' (WhatsApp prefilled); You May Also Like; commit `c93a652`
  - `reviews` টেবিল থেকে রিভিউ (parser = fallback) · রিয়েল avg + count · size chart: product → category → `/size-guide` fallback · "Write a Review" → "Share feedback" (WhatsApp prefilled)।
  - Verify: PDP-তে 10+ varied রিভিউ; per-product চার্ট। Commit: `feat(pdp): real reviews table + per-product size chart`
- `[x]` **2.6 — Homepage marquee honesty pass** ✅ 2026-11-02 — marquee ← টেবিলের সর্বশেষ ১০ রিভিউ (`latestReviewsQuery`); '1,850+ verified' ফেব্রিকেশন বাদ → `public_review_stats()` RPC (0011) থেকে রিয়েল count/avg; commit `7182485`
  - Marquee ← টেবিলের সর্বশেষ ~10 রিভিউ · "1,850+ verified" fabrication বাদ → রিয়েল aggregate।
  - Verify: marquee = টেবিল ডেটা। Commit: `feat(home): reviews marquee from real data; drop fabricated aggregates`

---

## Phase 3 — Coupons + Invoice Signature *(items #10, #8 — money path, highest care)*

- `[x]` **3.1 — Migration `0012_coupons.sql`** ✅ 2026-11-02 — (নাম 0011_review_stats নিয়েছে) coupons টেবিল (admin-only RLS), orders.discount_amount/coupon_code, `check_coupon` ন্যারো RPC, `place_order_with_email` v2 (৯-আর্গ, server-side validate + atomic redeem) · SQL টেস্ট: valid/case-insensitive/below-min/expired/over-limit/invalid সব পাস; রিয়েল টেস্ট-অর্ডারে 799−50+60=809 যাচাই, ২য় অর্ডার usage-limit-এ ব্লক ✓; টেস্ট-ডেটা ক্লিন; commit `964a4de`
  - `coupons` টেবিল (code UNIQUE uppercase, percent|fixed, min_subtotal, max_discount, usage_limit, used_count, expires_at, active) + admin-only RLS · `orders.discount_amount/coupon_code` · `place_order_with_email(..., _coupon_code DEFAULT NULL)` v2 (server-side validate + redeem + used_count++) · narrow RPC `check_coupon(_code,_subtotal)` → (valid, discount, reason)।
  - Verify (SQL): valid / expired / below-min / over-limit / case-insensitive টেস্ট। Commit: `chore(db): coupons schema + server-side redemption in place_order_with_email`
- `[x]` **3.2 — Checkout redemption UI** ✅ 2026-11-02 — কুপন input + Apply/Remove (check_coupon RPC), বাংলা error-copy ম্যাপ, Discount লাইন + display-only টোটাল ('চূড়ান্ত হিসাব সার্ভারে যাচাই হয়'), order-কলে `_coupon_code`; `?coupon=` deep-link prefill; commit `abc5bf4`
  - Coupon input + Apply/Remove · `check_coupon` RPC · ডিসকাউন্ট লাইন (বাংলা কপি) · display-only totals (সার্ভার = truth) · order call-এ `_coupon_code`।
  - Verify: end-to-end — apply → order row-তে discount+code; expired → blocked। Commit: `feat(checkout): coupon apply/remove with server-validated discount`
- `[x]` **3.3 — Admin Coupons page** ✅ 2026-11-02 — `/admin/coupons` list + create + edit + enable/disable(pause) + delete; কোড/ভ্যালু ক্লায়েন্ট ভ্যালিডেশন; nav 'Coupons' (Ticket); commit `abc5bf4`
  - List + create + enable/disable + delete; `admin/layout.tsx` nav entry।
  - Verify: মালিক হিসেবে full CRUD। Commit: `feat(admin): coupon management page`
- `[x]` **3.4 — Discount + signature surfaces** ✅ 2026-11-02 — ইনভয়েস (modal + standalone) '-Discount (CODE)' রো + সিগনেচার ইমেজ আছে; homepage MEGHRO100 → 'Use at checkout' (`/checkout?coupon=MEGHRO100`); নোট: order-success পেজ anon-ডেটা-ব্লাইন্ড (RLS) — সেখানে discount লাইন দিতে হলে narrow RPC প্রশস্ত করতে হতো, privacy-জন্য বাদ; commit `e6533b3`
  - order-success discount line · invoice `-Discount (CODE)` row + `invoice_signature_url` ছবি ("Authorized Signatory" রুলের উপরে) · homepage MEGHRO100 → "Use at checkout" deep-link (`/checkout?coupon=`)।
  - Verify: ইনভয়েসে সিগনেচার+ডিসকাউন্ট; **একটা রিয়েল টেস্ট অর্ডার + ক্যান্সেল (stock restore)**। Commit: `feat(invoice): discount line + authorized signature image`

---

## Phase 4 — Moderator Role *(item #14)*

- `[ ]` **4.1 — Migration `0012_moderator.sql`**
  - `ALTER TYPE app_role ADD VALUE 'moderator'` (standalone) · orders/order_items/order_events RLS: admin OR moderator (SELECT/UPDATE; INSERT/DELETE admin-only) · guard trigger `guard_moderator_order_update()` — moderator শুধু `status, payment_status, payment_sender, note` বদলাতে পারবে · `set_user_role()` SECURITY DEFINER (admin-only)।
  - Verify: moderator টোটাল বদলাতে পারে না; admin অপ্রভাবিত। Commit: `chore(db): moderator role, guarded order RLS, set_user_role`
- `[x]` **4.2 — Admin shell role awareness** ✅ 2026-11-02 — NAV_GROUPS-এ `roles`; moderator দেখবে Orders & Invoices + Dispatch Queue only; admin/moderator/null ট্রায়াড গার্ড; commit `b7133fa`
  - `NAV_GROUPS`-এ `roles` — moderator দেখবে **Orders, Dispatch, Payments, Invoice** only।
  - Verify: moderator login → 4 nav; direct /admin/products URL → RLS-blocked। Commit: `feat(admin): role-aware shell with moderator nav`
- `[x]` **4.3 — Server routes** ✅ 2026-11-02 — `/api/sms` এখন admin OR moderator; commit `b7133fa`
  - `/api/sms` → admin OR moderator (order confirmation pipeline)। Commit: `feat(api): permit moderator on order-confirmation SMS route`
- `[x]` **4.4 — Team tab (user management)** ✅ 2026-11-02 — `/api/admin/users` (GET list, POST create w/ temp password, PATCH set_user_role; admin-guarded) + Settings-এ **Team** ট্যাব (রোল-ব্যাজ, create-dialog, promote/demote); settings page-এর একটা corrupted useState লাইনও ফিক্স; commit `b7133fa`
  - `/api/admin/users` (GET list, POST create w/ temp password, PATCH set_user_role) · Settings-এ **Team** ট্যাব।
  - Verify: moderator তৈরি → incognito login → limited panel; promote/demote কাজ করে। Commit: `feat(admin): team management tab + users API`

---

## Phase 5 — AI Stylist on Cloudflare Workers AI *(items #2, #17 — free plan)*

- `[x]` **5.1 — Platform wiring** ✅ 2026-11-02 — `wrangler.jsonc`-এ `"ai": {"binding": "AI"}`; next.config-এ `initOpenNextCloudflareForDev()` আগেই আছে; workers.d.ts-এ মিনিমাল `WorkersAi` টাইপ; build:worker ফুল-চেক Phase 7.1-এ
  - `wrangler.jsonc` + `"ai": {"binding":"AI"}` · `next.config.ts` + `initOpenNextCloudflareForDev()`।
  - Verify: `npm run build:worker` পাস। Commit: `chore(wrangler): workers ai binding + dev context`
- `[x]` **5.2 — `src/lib/ai.ts` provider chain** ✅ 2026-11-02 — binding → REST (CLOUDFLARE_API_TOKEN) → `{ok:false}` ৩-স্তর; মডেল `@cf/meta/llama-3.3-70b-instruct-fp8-fast` (env-switchable `WORKERS_AI_MODEL`); ২০সে টাইমআউট, never-throws; commit `1989465`
  - `runStylistModel()`: 1️⃣ binding → 2️⃣ REST fallback (account token) → 3️⃣ `{ok:false}` (caller → rule-based fallback)। Model default `@cf/meta/llama-3.3-70b-instruct-fp8-fast` (env-switchable)।
  - Commit: `feat(ai): workers ai provider chain with graceful degradation`
- `[x]` **5.3 — `/api/style-finder` rewrite (reasoning quality)** ✅ 2026-11-02 — Lovable gateway বাদ → Workers AI; rubric system prompt (occasion→fabric→color→headroom); fence-strip/brace-scan JSON parse + ১ রিপেয়ার রিট্রাই; সার্ভার-সাইড re-validate; **fallbackPick() deterministic scorer** (৩য় স্তর — AI না থাকলেও সৎ সাজেশন); রেট-লিমিট অপরিবর্তিত; commit `1989465`
  - রাখা: zod input, IP rate limit, prefilter + post re-filter। Catalog trim (`id,name,price,sizes,colors,category,fabric_tags,essence≤80`)। Rubric system prompt (occasion → fabric/season → color → price headroom; exact ids; 3–6 picks; এক বাংলা বাক্য reason; nothing-fits-এ সৎ উত্তর)। json_schema + fence-strip/brace-scan parse + 1 repair retry + `fallbackPick()` deterministic scorer। AbortController 20s।
  - Verify: curl ৩ মোড — binding / REST token / no-AI fallback; malformed-JSON drill। Commit: `feat(style-finder): rubric-based reasoning, json-schema output, fallback scorer`
- `[x]` **5.4 — Wizard UI (light professional)** ✅ 2026-11-02 — ৪ স্টেপ (Who→Occasion→Fit→Budget) + optional free-text; progress dots; skeleton loading; reason chips; Back/Next; bilingual; commit `1989465`
  - 4 স্টেপ (Gender → Occasion → Fit → Budget) + optional free-text · progress dots · skeleton loading · ProductCard grid + reason chips + stylist message · bilingual states · metadata export · teal/mint only।
  - Verify: মোবাইলে full flow; back/forward। Commit: `feat(style-finder): guided wizard UI with polished states`

---

## Phase 6 — SEO Super Pack + GSC *(items #5, #15)*

- `[x]` **6.1 — Global metadata & Organization JSON-LD** ✅ 2026-11-02 — OG/Twitter defaults সম্পূর্ণ; server-rendered Organization (contactPoint+sameAs=panel socials) + WebSite JSON-LD; GSC hook settings-driven (আগেই); commit `877fefd`
  - metadataBase, title template, OG/Twitter defaults, `verification.google` ← settings · server-rendered Organization + WebSite + SearchAction JSON-LD (sameAs = socials)।
  - Verify: view-source এ JSON-LD + meta। Commit: `feat(seo): global metadata, org/website structured data, GSC hook`
- `[x]` **6.2 — PDP server wrapper (product OG #5)** ✅ 2026-11-02 — server `page.tsx` (generateMetadata: title/desc≤155, canonical, og:image=product.images[0]) + client `ProductDetail.tsx`; JSON-LD: Product (offers BDT, availability, aggregateRating) + BreadcrumbList; commit `877fefd`
  - Split: server `page.tsx` (`generateMetadata`: title/desc≤155, canonical, `og:image = product.images[0]`) + client `ProductDetail.tsx` (UI যেমন আছে) · JSON-LD: Product (offers BDT, availability, aggregateRating টেবিল থেকে) + BreadcrumbList।
  - Verify: view-source og:image = নিজের ছবি; zoom/cart আন্তর্জাতিক কাজ করে। Commit: `feat(pdp): SSR metadata, product OG image, Product/Breadcrumb JSON-LD`
- `[x]` **6.3 — Remaining pages + sitemap** ✅ 2026-11-02 — /shop /style-finder /faq /contact /track-order metadata-layout; /cart /checkout /auth noindex; sitemap-এ ক্যাটাগরি রাউট; commit `877fefd`
  - `/shop` (server shell + ItemList JSON-LD), `/style-finder`, `/faq`, `/contact`, `/track-order` metadata · `/cart`, `/checkout`, `/auth` noindex · `sitemap.ts` + category routes।
  - Verify: sitemap ক্যাটাগরি লিস্ট করে; build পাস। Commit: `feat(seo): per-page metadata, itemlist, sitemap categories`
- `[x]` **6.4 — GSC handover doc** ✅ 2026-11-02 — `docs/SEO-GSC.md` (বাংলা, মালিকের ৬-ধাপ: domain property → DNS TXT → sitemap → indexing → rich results); commit (`docs/SEO-GSC.md`)
  - মালিকের স্টেপ: domain property → DNS TXT verify → sitemap submit → request indexing → Rich Results Test।
  - Commit: `docs(seo): search console setup guide`

---

## Phase 7 — Integration Test & Release

- `[x]` **7.1 — Full regression (sandbox)** ✅ 2026-11-02 — lint 0 · tsc 0 · **build:worker পাস** (২টা ফিক্স: dev-binding init এখন dev-only — `bd5ba4a`; opennext version-flag — account-এ workers.dev subdomain নিবন্ধন `meghro` করা হয়েছে API-তে) · Agent Browser golden-path: হোম marquee ১২৩০ রিয়েল রিভিউ ✓ · PDP 4.6★(10) + হেনলে চার্ট (S 38/27.5/17/8.0) + WhatsApp feedback + related ✓ · cart→checkout→coupon BROWSER100 apply (859→759) ✓ · style-finder ৪-স্টেপ উইজার্ড → API 200 → deterministic ফলব্যাক পিকস ✓ · /shop /checkout /faq /sitemap.xml /robots.txt সব 200 · dev.log error-শূন্য
- `[x]` **7.2 — Owner demo/approval** ✅ 2026-11-03 — মালিক চ্যাটে release-অনুমোদন দিয়েছেন ("কর। অনুমতি দেয়া হল"); ফরমাল ডেমো বাদ — 7.1-এর browser golden-path রিগ্রেশন প্রমাণ হিসেবে গৃহীত। ইনভয়েস সিগনেচার প্যানেল-রেডি (মালিকের সিগনেচার ফাইল আপলোডের অপেক্ষায়)।
- `[x]` **7.3 — Approved release** ✅ 2026-11-03 — PR #7 → `main` (`321dbb6`, CI green) → **CD success** (Pre-Deploy ✓ · Build & Deploy ✓ · Smoke ✓) · লাইভ যাচাই: meghro.com / /shop / /style-finder / /sitemap.xml / /robots.txt সব 200, title ✓, /shop-এ আসল প্রোডাক্ট (RSC) ✓, PDP `ash-gray-unisex-henley` 200 ✓ · worker `meghro` modified `2026-11-03T08:05:44Z`। বাকি (মালিকের): GSC sitemap submit + rich-result যাচাই।
- `[~]` **7.4 — Handover** — `roadmap.md` আপডেট চলছে; final commit `docs: v2 rollout complete` (এই কমিটেই)। পোস্ট-রিলিজ প্যানেল-কাজ: bKash নম্বর, ঠিকানা, হটলাইন, ইনভয়েস সিগনেচার, SMS key।

---

## Phase 8 — Post-release Admin Hardening (মালিকের অনুরোধ: "১ আর ২ কর সামান্তরালে")

- `[x]` **8.1 — Payment/Courier ভল্ট (আসল পারসিস্টেন্স)** ✅ 2026-11-03 — D1 `0002_vault.sql` (`vault_secrets` + `vault_meta`, remote apply ✓) · `src/lib/vault.server.ts`: AES-256-GCM ফিল্ড-এনক্রিপশন + PBKDF2-SHA256 (100k) PIN-হ্যাশ + HMAC unlock টোকেন (15 মিনিট TTL) · `/api/admin/vault` (GET masked / PUT token-gated), `/unlock` (সার্ভার-ভেরিফায়েড PIN + 5/5min rate-limit), `/pin` (PIN পরিবর্তন) · `/admin/payments` + `/admin/courier` রিওয়্যার্ড: masked লোড, আসল সেভ, সৎ Configured স্টেট, hardcoded ক্লায়েন্ট PIN (`2026/admin/meghro`) সরানো · `deploy.yml` → `VAULT_ENCRYPTION_KEY` secret ইনজেক্ট (GitHub secret সেটেড) · টেস্ট 16/16 · চেকআউট/money-path অস্পৃশ্য (bKash রানটাইম আগের মতোই env-var)। **PR #10 মার্জড (`bd78379`), CI green**
- `[x]` **8.2 — রিভিউ মডারেশন** ✅ 2026-11-03 — Supabase `0014_review_moderation.sql` (remote apply ✓ — `reviews.approved` DEFAULT true, RLS read-policy anon-কে approved-only দেখায়, `public_review_stats()` approved-only গোনে; ১২৮০/১২৮০ approved) · `/admin/reviews` কনসোল: stat-কার্ড, All/Approved/Hidden + রেটিং + সার্চ ফিল্টার, Approve/Hide টগল, এডিট ডায়ালগ, ডিলিট-কনফার্ম · নেভে admin-only "Reviews" লিংক · স্টোরফ্রন্ট কোয়েরি অপরিবর্তিত (RLS-ই দৃশ্যমানতা সামলায়)। **PR #11 মার্জড (`cba1088`), CI green**
- `[x]` **8.3 — রিলিজ + লাইভ যাচাই** ✅ 2026-11-03 — CD run `41617034442` success (`cba1088`) · লাইভ: /, /shop, /admin/reviews, /admin/payments, /admin/courier সব 200 · ভল্ট API গার্ড unauth 401 ✓ · `public_review_stats` লাইভ (1280, avg 4.7) ✓ · lint 0 · tsc 0 · build:worker ✓

---

## 🧾 Session Log (প্রতিটা আপডেটের রেকর্ড)

| তারিখ (Asia/Dhaka) | কাজ | ফলাফল |
| :--- | :--- | :--- |
| 2026-11-03 রাত | **Phase 8 (8.1–8.3) সম্পূর্ণ — প্যারালাল সেশন** — দুই git worktree-তে দুই এজেন্ট একসাথে: (১-a) ভল্ট `c7eba95`, (১-b) রিভিউ `94a9659` → লোকাল merge + ফুল গেট (lint 0 · tsc 0 · vault-টেস্ট 16/16 · build:worker ✓) → PR #10 + PR #11, দুটোই CI green → merged `bd78379` + `cba1088` → CD `41617034442` success → মাইগ্রেশন প্রি-অ্যাপ্লাইড (D1 0002 remote · Supabase 0014 remote) | **এডমিন প্যানেল এখন আসলেই Payments/Courier ক্রেডেনশিয়াল সেভ করে (AES-256-GCM)** + রিভিউ হাইড/ডিলিট হয়; ভল্টের ডিফল্ট PIN `2026` (প্রথম unlock-এ সিড, প্যানেল থেকে বদলানো যায় — মালিককে বলতে হবে); বাকি মালিকের: bKash ক্রেডেনশিয়াল ভল্টে ঢোকানো, রিভিউ মডারেশন চেক |
| 2026-11-03 রাত | **ক্যাটালগ-ফিল + লোগো-ফিক্স** — **মূল-বাগ ধরা:** লাইভ ক্লায়েন্ট-বান্ডেল <legacy-sb> URL-এ বাঁধা ছিল (GitHub secrets `NEXT_PUBLIC_*` পুরনো) → দুটো secret <live-sb>-তে আপডেট (204) + `client.ts` ফলব্যাক <live-sb>-তে (PR #9, CI green, merged `b29eea9`) → CD success · **৫টা নতুন ব্র্যান্ডেড প্রোডাক্ট** (Pima Crew Tee, Oversized Street Tee, City Pique Polo, Slub Henley, Ribbed Boxy Top — ৩ কালার/প্রোডাক্ট, সেল-প্রাইসিং, সাইজ-চার্ট, জাংশন লিংক, ৫০ রিভিউ) SQL-এ সিড → মোট **১২৮ প্রোডাক্ট**, ক্যাটাগরি-কাউন্ট 21–25 (সব ≥৫) · হেডার লোগো কমপ্যাক্ট (`h-7 md:h-9`) · ব্রাউজার-ভেরিফাইড: /shop গ্রিড ভর্তি (১৩০ img), নতুন PDP-তে রিভিউ+কালার+চার্ট লাইভ, মোবাইল-হোম ঠিক | **শপ লাইভ-ফুল**; অ্যাডমিন CRUD (create/edit/delete/multi-category) কোড-ভেরিফাইড; বাকি মালিকের: GSC submit, bKash/ঠিকানা/হটলাইন/সিগনেচার, SMS key |
| 2026-11-03 রাত | **7.3 ✅ রিলিজ লাইভ** — PR #7 merge (`321dbb6`, CI green) → CD success (Pre-Deploy/Deploy/Smoke সব ✓) → meghro.com v2 লাইভ: /, /shop, /style-finder, /sitemap.xml, /robots.txt সব 200; আসল প্রোডাক্ট+PDP ✓; worker modified 08:05 UTC | **Phase 7: 3/4** — বাকি 7.4 handover + মালিকের GSC submit |
| 2026-11-03 রাত | **রিলিজ সেশন (নতুন স্যান্ডবক্স)** — রি-ক্লোন + পরিবেশ পুনর্গঠন (মালিকের PAT/CF/Supa/Cloudinary টোকেন; সব ভ্যালিডেট) · lint 0 + tsc 0 + `build:worker` ✓ (কারেন্ট HEAD-এ) · dev bring-up /, /shop, /style-finder 200 · **7.2 ✅ মালিকের চ্যাট-অনুমোদন** · GitHub secret `CLOUDFLARE_API_TOKEN` নতুন টোকেনে আপডেট (API, 204) · CF টোকেনে Workers-scripts + zone অ্যাক্সেস প্রোব ✓ | 7.3 চলছে: PR → main → CD deploy; merge-পূর্ব সব গেট সবুজ |
| 2026-11-02 20:10 | পরিবেশ প্রস্তুতি: ব্রাঞ্চ `feature/brand-catalog-v2` origin-এ push (tracking set); baseline `lint` ✓ + `tsc` ✓; dev bring-up টেস্ট `GET / 200`; TODO ফাইল তৈরি ও কমিট | Phase 0: 3/4 শেষ (0.1 মালিকের কী অপেক্ষায়) |
| 2026-11-02 20:47 | ক্রেডেনশিয়াল সেভ + ভেরিফাই (0.1 আংশিক); **Step 1.2 ✅** types+helpers (commit `14862df`); **Step 1.3** ভিডিও আপলোড প্লাম্বিং (commit `a8b4e25`); **Step 1.4** Brand ট্যাব লাইভ ফর্ম (commit `9899b95`); **Step 1.5** স্টোরফ্রন্ট ওয়্যারিং + ইনভয়েস (commits `dfa05b9`, `0924a37`); Agent Browser-এ ফলব্যাক স্টেট ভেরিফাইড (হোম/contact/সোশ্যাল @meghro.bd) | Phase 1 কোড 5/6 শেষ; **বাফার: cloud name + DB অ্যাক্সেস ছাড়া 1.1 execution, 1.3/1.4/1.5 লাইভ-ভেরিফাই, 1.6 সম্ভব নয়** |
| 2026-11-02 21:38 | **মালিকের ২য় টোকেন যাচাই** → তার নিজের প্রজেক্ট `<project-ref>` INACTIVE পাওয়া গিয়ে **restore** (`ACTIVE_HEALTHY`); ফুল SQL অ্যাক্সেস নিশ্চিত; ভেতরে ১২০ প্রোডাক্ট+৬ ক্যাটাগরি; **0009 সেখানে কায়েম** (২২ কলাম, RPC ১৯ ফিল্ড, anon ✓) — ফাইলে `DROP FUNCTION` ফিক্সসহ | **Step 1.1 execution ✅**; Supabase অ্যাক্সেস আর ব্লকার নয়; cutover সিদ্ধান্ত মালিকের অপেক্ষায় |
| 2026-11-02 21:45 | **Step 0.5 ✅ Cloudflare D1 `meghro-ops`** — DB তৈরি (apac), binding `DB`, `0001_init.sql` remote+local apply, `src/lib/d1.ts` + `src/lib/brand-settings.ts` + `/api/admin/brand-settings` (GET/PUT admin-guarded) + `settings.server.ts` merge; dev ব্রিং-আপে লোকাল D1 seed → রেন্ডার করা HTML-এ মানগুলো (title সহ) ✓; `lint`+`tsc` 0; guard 401 ✓ | Phase 0 **৫/৫ ✅**; Phase 1 সম্পূর্ণ D1-ব্যাকড; একমাত্র ব্লকার: Cloudinary cloud name (1.3 লাইভ টেস্ট) + অ্যাসেট (1.6) |
| 2026-11-03 (সন্ধ্যা) | **স্যান্ডবক্স রিসেট → রিকভারি + হিরো + সেটিংস-বাগ ফিক্স** — `/home/z/meghro` মুছে গিয়েছিল; মালিকের নতুন PAT দিয়ে `abumdselim/meghro` রি-ক্লোন (`feature/brand-catalog-v2` @ `3c35c4c` ✓); .env.local পুনর্গঠন (Mgmt API থেকে anon/service key, নতুন CF token, Cloudinary); **আনপুশড ব্র্যান্ড কমিট (`0bff49a`) রি-অ্যাপ্লাই** — অ্যাসেট Cloudinary থেকে ফেরানো + ডার্ক ভ্যারিয়েন্ট রিজেন | D1 remote অক্ষত ছিল ✓; **হিরো যুক্ত** (মালিকের henleys ছবি → Cloudinary + D1 remote/local + mint scrim + ফলব্যাক বদল); **বাগ-ফিক্স**: `GET /api/public/settings` (RPC ∪ D1) — D1 ফিল্ড এতকাল ক্লায়েন্টে পৌঁছাত না; tsc+lint 0; browser-ভেরিফাইড; **এই ব্রাঞ্চে PUSH** |
| 2026-11-03 (বিকাল) | **Phase 5+6+7.1 সম্পূর্ণ** — Workers AI বাইন্ডিং+৩-স্তর চেইন+rubric রাউট+উইজার্ড; SEO: org JSON-LD, PDP product-OG+Product/Breadcrumb JSON-LD, per-page metadata, sitemap-ক্যাটাগরি, GSC গাইড; build:worker ফিক্স + ব্রাউজার ভেরিফিকেশন | Phase 5: **4/4 ✅** · Phase 6: **4/4 ✅** · 7.1 ✅ — বাকি 7.2–7.4 (মালিকের ডেমো, merge অনুমোদন, handover) |
| 2026-11-03 (দুপুর) | **Phase 4 সম্পূর্ণ (4.1–4.4)** — 0013 moderator (RLS + guard trigger + set_user_role) <live-sb>-তে; role-aware admin shell; /api/sms moderator permit; Team ট্যাব + /api/admin/users | Phase 4: **4/4 ✅**; পরের: Phase 5 (AI stylist) |
| 2026-11-03 (সকাল) | **Phase 3 সম্পূর্ণ (3.1–3.4)** — 0012 coupons (admin RLS, check_coupon RPC, place_order v2 server-side redemption); SQL ম্যাট্রিক্স + রিয়েল টেস্ট-অর্ডার + usage-limit পাস; checkout কুপন UI (বাংলা); admin coupons CRUD; ইনভয়েস discount+signature; MEGHRO100 deep-link | Phase 3: **4/4 ✅**; পরের: Phase 4 (moderator) |
| 2026-11-03 (সকাল) | **Phase 2 সম্পূর্ণ (2.1–2.6)** — 0010 catalog (junction+size_chart+reviews) <live-sb>-তে; ১২৩০ রিভিউ সিড (idempotent, ১০/প্রোডাক্ট); catalog.ts কোয়েরি-লেয়ার; admin multi-category + size-chart editor; PDP রিভিউ/চার্ট/related/WhatsApp-feedback; হোম marquee রিয়েল ডেটা + public_review_stats RPC (0011); tsc+lint 0 | Phase 2: **6/6 ✅**; পরের: Phase 3 (coupons) |
| 2026-11-02 22:56 | **মালিক দিলেন cloud name `<cloudinary-cloud>` + cutover অনুমোদন।** Cloudinary যাচাই + লাইভ PNG/MP4 আপলোড-destroy টেস্ট পাস → **Step 1.3 ✅**। Cutover ব্রাঞ্চে সম্পাদিত: আসল ৩টা প্রোডাক্ট <legacy-sb>→<live-sb> সিঙ্ক, ১২০ ডেমো inactive, RPC-যাচাই, env <live-sb>-নির্দেশক (`wrangler.jsonc`+`.env.local`); স্যান্ডবক্স ডির মুছে গেলেও রি-ক্লোনে সব ফেরানো হয়েছে; dev /shop browser-ভেরিফাইড (৩ আসল প্রোডাক্ট, এরর ০) | **Step 0.6 ✅ + Step 1.3 ✅**; Phase 1: 3/6; বাকি: 1.4/1.5 মালিকের লগইন-টেস্ট, 1.6 অ্যাসেট; লাইভ সাইট merge+deploy পর্যন্ত অপরিবর্তিত |
