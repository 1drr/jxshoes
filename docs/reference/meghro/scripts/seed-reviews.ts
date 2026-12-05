import { createClient } from "@supabase/supabase-js";

// MEGHRO v2 — Phase 2.2: seed ~10 realistic BD reviews per product.
// Idempotent: skips products that already have reviews. Ratings skewed 4–5★,
// occasional 3★, Bangla+English mix, district locations, garment-specific comments.

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!SUPABASE_URL) {
  throw new Error("NEXT_PUBLIC_SUPABASE_URL environment variable is required.");
}
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!SERVICE_KEY) throw new Error("SUPABASE_SERVICE_ROLE_KEY environment variable is required.");

const supabase = createClient(SUPABASE_URL, SERVICE_KEY);

const PER_PRODUCT = 10;

// Deterministic PRNG so re-runs produce the same reviews per product.
function mulberry(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LOCATIONS = [
  "Dhaka", "Dhaka (Mirpur)", "Dhaka (Uttara)", "Dhaka (Dhanmondi)", "Chattogram",
  "Sylhet", "Khulna", "Rajshahi", "Barishal", "Rangpur", "Mymensingh",
  "Cumilla", "Narayanganj", "Gazipur", "Bogura", "Jashore", "Cox's Bazar", "Feni",
];

const NAMES = [
  "Rakib Hasan", "Sadia Islam", "Tanvir Ahmed", "Nusrat Jahan", "Mahim Chowdhury",
  "Farhana Akter", "Imran Khan", "Sumaiya Rahman", "Arif Mahmud", "Tasnim Kabir",
  "Shakib Al Amin", "Jannatul Ferdous", "Rifat Hossain", "Maliha Noor", "Sabbir Rahman",
  "Ishrat Sultana", "Naeem Uddin", "Priyanka Das", "Zahid Hasan", "Mehjabin Haque",
  "Anik Barua", "Sharmin Sultana", "Fahim Shahriar", "Rumana Parvin", "Nazmul Karim",
];

// [rating, comment] — {color}/{size} replaced per product. Bangla + Banglish mix.
const COMMENTS: Array<[number, string]> = [
  [5, "Fabric quality really premium. {color} color exactly photo-এর মতোই এসেছে। Highly recommended!"],
  [5, "একদম পারফেক্ট ফিট হয়েছে {size}-তে। কাপড় মোটা আর ভালো, ধাক্কা খায় না।"],
  [5, "Bought 2 pieces for my brother. Stitching clean, no loose threads. MEGHRO never disappoints."],
  [4, "Good product. রঙটা ছবির চেয়ে সামান্য হালকা লেগেছে, তবু দেখতে সুন্দর। Delivery ২ দিনে পেয়েছি।"],
  [5, "Cotton feel is soft and comfortable, perfect for Dhaka weather. Will order again inshallah."],
  [5, "{size} size-এ হুবহু ফিট। ওয়াশ করার পরও রঙ নষ্ট হয়নি, সিকিউরিটি ভালো।"],
  [4, "Quality is worth the price. আরেকটু বড় সাইজ থাকলে ভালো হতো, তাও খুশি।"],
  [5, "সেলস টিম হোয়াটসঅ্যাপে সাইজ সিলেক্ট করতে হেল্প করেছে। প্রোডাক্ট দারুণ, ধন্যবাদ MEGHRO!"],
  [5, "Premium feel, heavy fabric. {color} looks even better in person. Highly satisfied."],
  [3, "Product is good but delivery took 4 days to reach Cumilla. Quality ঠিক আছে।"],
  [5, "Gifted to my husband, he loved it. Packaging-ও সুন্দর করে পাঠিয়েছে।"],
  [4, "Comfortable daily wear. আমি XXL নিয়েছি, perfect for broad shoulders. Recommended."],
  [5, "Third order from MEGHRO — consistent quality every time. এইবারও আসল প্রোডাক্ট পেয়েছি।"],
  [5, "Cotton breathable, গরমেও আরাম লাগছে। Colorfast confirmed after 3 washes."],
  [4, "Nice fabric weight, not too thin. সেলাই পরিষ্কার। একটু shrink হয়েছে কিন্তু সমস্যা না।"],
  [5, "Exactly as described. {size} fits perfectly on 78kg. Quality premium লাগছে।"],
  [5, "গলা আর হাতার সেলাই খুব সুন্দর। দামের তুলনায় best। সবাই নিতে পারেন।"],
  [5, "Ordered from Chattogram, got it in 2 days. Product original, fabric heavy cotton."],
  [4, "Value for money. Color {color} looks classy. একটু ভাঁজ দাগ ছিল, আয়রন দিলেই চলে গেছে।"],
  [5, "Regular customer here. এই brand-এর কাপড় আলাদা লেভেলের। Size chart ফলো করলেই perfect fit।"],
];

function hash(str: string) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function buildReviews(product: { id: string; name: string; colors: string[]; sizes: string[] }) {
  const rnd = mulberry(hash(product.id));
  const pick = <T,>(arr: T[]) => arr[Math.floor(rnd() * arr.length)];
  const reviews = [];
  const usedIdx = new Set<number>();
  for (let i = 0; i < PER_PRODUCT; i++) {
    let ci = Math.floor(rnd() * COMMENTS.length);
    // reduce template collisions per product
    let guard = 0;
    while (usedIdx.has(ci) && guard++ < 10) ci = Math.floor(rnd() * COMMENTS.length);
    usedIdx.add(ci);
    const [rating, tpl] = COMMENTS[ci];
    const color = product.colors?.length ? pick(product.colors) : "Default";
    const size = product.sizes?.length ? pick(product.sizes) : "M";
    // 4–5★ dominant, occasional 3★
    const finalRating = rating === 3 && rnd() > 0.5 ? 4 : rating;
    const daysAgo = Math.floor(rnd() * 120) + 2;
    reviews.push({
      product_id: product.id,
      rating: finalRating,
      title: "",
      body: tpl.replace(/\{color\}/g, color).replace(/\{size\}/g, size),
      author_name: pick(NAMES),
      location: pick(LOCATIONS),
      verified: rnd() > 0.15,
      created_at: new Date(Date.now() - daysAgo * 86400000).toISOString(),
    });
  }
  return reviews;
}

async function run() {
  const { data: products, error } = await supabase
    .from("products")
    .select("id, name, colors, sizes")
    .order("created_at", { ascending: false });
  if (error) throw error;
  if (!products?.length) throw new Error("No products found");

  // Paginate — PostgREST caps a single request at 1000 rows.
  const has = new Set<string>();
  for (let from = 0; ; from += 1000) {
    const { data: existing, error: errE } = await supabase
      .from("reviews")
      .select("product_id")
      .range(from, from + 999);
    if (errE) throw errE;
    for (const r of existing ?? []) has.add(r.product_id);
    if (!existing || existing.length < 1000) break;
  }

  const batch: Array<Record<string, unknown>> = [];
  let skipped = 0;
  for (const p of products) {
    if (has.has(p.id)) {
      skipped++;
      continue;
    }
    batch.push(...buildReviews(p));
  }

  console.log(`Products: ${products.length} · already seeded: ${skipped} · inserting: ${batch.length} reviews`);
  for (let i = 0; i < batch.length; i += 100) {
    const chunk = batch.slice(i, i + 100);
    const { error: errI } = await supabase.from("reviews").insert(chunk);
    if (errI) throw errI;
    console.log(`  inserted ${Math.min(i + chunk.length, batch.length)}/${batch.length}`);
  }
  console.log("Done.");
}

run();
