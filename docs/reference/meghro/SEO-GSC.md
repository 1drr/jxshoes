# MEGHRO — Google Search Console Setup Guide (মালিকের জন্য)

> **বাংলা:** এই গাইডটা ফলো করলেই meghro.com Google Search Console-এ কানেক্ট ও ইনডেক্স হয়ে যাবে।
> সাইটের কোড সাইড রেডি — GSC কোড প্যানেল থেকে বসালেই অটো-যুক্ত হবে (নিচে ধাপ ৩)।

## ধাপ ১ — Domain property তৈরি

1. https://search.google.com/search-console এ যান → মালিকের Google অ্যাকাউন্ট দিয়ে লগইন।
2. **Add property** → **Domain** টাইপ সিলেক্ট করুন (URL prefix নয়)।
3. ডোমেইন লিখুন: `meghro.com` → Continue।

## ধাপ ২ — DNS TXT দিয়ে ভেরিফিকেশন

1. Google একটা TXT রেকর্ড দেখাবে — `google-site-verification=XXXXXXXX...` ফরম্যাটে।
2. ডোমেইনের DNS (Cloudflare dashboard → meghro.com → DNS → Records) এ যান:
   - Type: `TXT`, Name: `@`, Content: পুরো `google-site-verification=...` স্ট্রিং, TTL: Auto।
3. Cloudflare-এ সেভ করে GSC-তে ফিরে **Verify** চাপুন (propagation-এ ৫–১০ মিনিট লাগতে পারে)।

## ধাপ ৩ — সাইটে ভেরিফিকেশন কোড (বিকল্প/অতিরিক্ত)

Domain property-তে DNS-ই যথেষ্ট। URL-prefix property চাইলে:

1. Admin panel → **Settings → Brand Identity & Support → SEO** সেকশনে `gsc_verification` ফিল্ডে কোডটা পেস্ট করুন (`google-site-verification=...` — পুরোটাই বা শুধু ভ্যালু)।
2. সেভ করলেই `<meta name="google-site-verification">` সাইটের সব পেজের head-এ চলে যাবে (settings-driven)।

## ধাপ ৪ — Sitemap সাবমিট

1. GSC-র বাম মেনু → **Sitemaps**।
2. লিখুন: `sitemap.xml` → Submit।
   - sitemap-এ আছে: স্ট্যাটিক পেজ, ক্যাটাগরি URL, সব প্রোডাক্ট।

## ধাপ ৫ — ইনডেক্সিং ত্বরান্ত (ঐচ্ছিক)

- GSC → URL Inspection → `https://meghro.com` এবং কয়েকটা গুরুত্বপূর্ণ প্রোডাক্ট URL দিয়ে **Request Indexing**।

## ধাপ ৬ — Rich Results যাচাই

- https://search.google.com/test/rich-results — প্রোডাক্ট URL টেস্ট করুন।
- সাইটে সার্ভার-রেন্ডারড থাকছে: `Product` (offers BDT, availability, aggregateRating), `BreadcrumbList`, `Organization`, `WebSite` JSON-LD।

## যাচাই চেকলিস্ট

- [ ] GSC Domain property verified (DNS TXT)
- [ ] `sitemap.xml` submitted, "Success"
- [ ] Rich Results Test: Product — 0 errors
- [ ] View-source: `<meta name="google-site-verification">` (যদি ধাপ ৩ করা হয়)
- [ ] ২–৪ সপ্তাহে Pages রিপোর্টে ইনডেক্স কাউন্ট বাড়ছে
