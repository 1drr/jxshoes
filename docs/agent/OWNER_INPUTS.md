# OWNER_INPUTS.md — facts waiting on the store owner

Nothing below exists in the codebase — placeholders and empty settings are
used instead (rule: never invent business facts). When the owner supplies
a value it goes into the **admin panel → Settings** (D1 `store_settings`)
or **wrangler secret**, never into code.

## Brand identity

| Input | Where it lands | Status |
| --- | --- | --- |
| Final brand name (current default: "JxShoes") | Settings → Brand → brand_name | default in use |
| Tagline | Settings → Brand → tagline | default in use |
| Logo files (wide + mark, light + dark) | Settings → Brand → logo_url (upload via media) | placeholder wordmark in `public/brand/` |
| Favicon + apple-touch icon | Settings → Brand → favicon_url | placeholder in use |
| OG share image (1200×630) | Settings → Brand → default_og_url | placeholder in use |
| Homepage hero image/video | Settings → Brand → hero_media_url | placeholder in use |
| Story / about-page copy (shoe store) | content milestone | genericized interim |

## Contact & support

| Input | Where it lands | Status |
| --- | --- | --- |
| Hotline phone | Settings → Customer care → hotline_phone | hidden until set |
| WhatsApp number | Settings → whatsapp_number | hidden until set (order-success + product feedback buttons) |
| Support email | Settings → contact_email | hidden until set |
| Shop address | Settings → shop_address | hidden until set |
| Business hours | Settings → business_hours | hidden until set |
| Facebook / Instagram / TikTok handles | Settings → socials | links hidden until set |

## Payments & logistics

| Input | Where it lands | Status |
| --- | --- | --- |
| bKash number (delivery-fee advance) | Settings → Payment → bkash_number | pay page shows no number until set |
| Nagad number (if used) | vault scope (G2) | not configured |
| Delivery fees inside/outside Dhaka | Settings → Logistics | D1 defaults 60/120 active — confirm |
| Courier accounts (Steadfast/Pathao/RedX/Paperfly) | Admin → Courier vault (PIN-protected) | vault empty; PIN enrollment ready |
| Free-shipping threshold / exchange window (if wanted) | G2 settings fields | not yet requested |

## Marketing & SEO

| Input | Where it lands | Status |
| --- | --- | --- |
| Meta Pixel ID | Settings → Marketing → meta_pixel_id | pixel never fires until set |
| Google Search Console verification token | Settings → SEO → gsc_verification | absent |
| Custom domain (e.g. jxshoes.com.bd) | DNS + wrangler routes at cutover | workers.dev staging only |
| First-order coupon (code + value) | Admin → Coupons | none (MEGHRO100 was removed with the rebrand) |

## Providers & credentials (via `wrangler secret put --env <env>`)

| Input | Where it lands | Status |
| --- | --- | --- |
| Email provider choice (Cloudflare Email Sending vs external SMTP/API) + domain delegation | `src/lib/email-templates/send-email.ts` transport (G2 wires it) | order-email answers 503 today |
| SMS gateway key (bulksmsbd.net) + sender ID | `SMS_API_KEY` / `SMS_SENDER_ID` secrets | SMS route answers 503 today |
| Workers AI model preference (default llama-3.3-70b) | `WORKERS_AI_MODEL` var | default in use |

## Catalog (first data milestone)

| Input | Where it lands | Status |
| --- | --- | --- |
| Shoe categories (Men/Women/Kids/Sports/…?) | Admin → Categories | empty |
| Product list (name, price, sizes, colors, images, stock) | Admin → Products (or seed script once provided) | empty — nothing fabricated |
| Size chart format (EU/UK/BD shoe sizes) | size-guide content milestone | apparel-era chart still shown |
| Invoice signature image | Settings → invoice_signature_url | invoices omit it |
