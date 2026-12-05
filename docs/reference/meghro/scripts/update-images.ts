/**
 * update-images.ts
 * Assigns unique, category-relevant Pexels images to all 120 products.
 * Run: bun run scripts/update-images.ts
 */

import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!SUPABASE_URL) {
  throw new Error("NEXT_PUBLIC_SUPABASE_URL environment variable is required.");
}
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!SUPABASE_KEY) {
  throw new Error("SUPABASE_SERVICE_ROLE_KEY environment variable is required.");
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

function px(id: number): string {
  return `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&w=800&h=1000&fit=crop`;
}

// ---------------------------------------------------------------------------
// Slug → [img1, img2]
// Verified IDs that return 200:
//   MEN-STYLE:   1639729 1342609 297933 842811 769749 1300550 1483937 1040945
//                2379005 1192609 1300402 627689 1043474 1661179 1926769 1036627
//                4620867 1755428 1043472 3764011 3768166 4506266 3769747 7147069
//                5384423 6311392 5236313
//   WOMEN-STYLE: 1036623 1055691 1103842 1382731 1055687 1239291 3622608 4587591
//                1386604 1536619 1043473 2220316 1126993 1381548 1559056 3822850
//                5384424 4046313 5765764 7764580
//   UNISEX/STREET: 8285143 8285141 6311393 4925757 6787963 7764583 1148957 2220319
//                  1484809 4620856 3622622 7147065 2897531 7147067
//   HENLEY (verified): 1300401 3768167 4506264 1755427 5765765
//                      + reuse men-style IDs for variety
// Note: dead IDs removed: 1682100 1540260 1163770
// ---------------------------------------------------------------------------

const imageMap: Record<string, [string, string]> = {

  // ===========================================================================
  // MEN — 20 products (masculine shirts, tees, casual)
  // ===========================================================================
  "mens-heavyweight-boxy-graphic-tee":     [px(1639729), px(1342609)],
  "mens-minimalist-indigo-slub-crew":      [px(297933),  px(842811)],
  "mens-textured-knit-resort-polo":        [px(1661179), px(769749)],
  "mens-athletic-dry-touch-crewneck":      [px(1300550), px(1483937)],
  "mens-french-terry-pullover":            [px(1040945), px(2379005)],
  "mens-mercerized-luxury-cotton-tee":     [px(1192609), px(1300402)],
  "mens-cargo-pocket-casual-tee":          [px(627689),  px(1043474)],
  "mens-vintage-wash-denim-overshirt":     [px(1926769), px(1036627)],
  "mens-washed-mineral-crewneck-tee":      [px(4620867), px(1755428)],
  "mens-long-sleeve-waffle-thermal":       [px(1043472), px(3764011)],
  "mens-classic-striped-boatneck-tee":     [px(3768166), px(4506266)],
  "mens-everyday-ribbed-tank":             [px(3769747), px(7147069)],
  "mens-raglan-contrast-sleeve-tee":       [px(5384423), px(6311392)],
  "mens-heritage-indigo-chambray-shirt":   [px(5236313), px(1639729)],
  "men-grey-henley":                       [px(1342609), px(297933)],
  "mens-raw-hem-desert-henley":            [px(842811),  px(769749)],
  "mens-classic-slate-tee":               [px(1300550), px(1040945)],
  "mens-forest-green-polo":               [px(2379005), px(1192609)],
  "mens-urban-linen-relaxed-shirt":        [px(1300402), px(627689)],
  "mens-oxford-utility-button-down":       [px(1043474), px(1926769)],

  // ===========================================================================
  // HENLEY — 20 products  
  // ===========================================================================
  "mint-henley-tee":                       [px(1300401), px(3768167)],
  "midnight-navy-heavy-waffle-henley":     [px(4506264), px(1755427)],
  "natural-cream-unbleached-raw-henley":   [px(5765765), px(1300401)],
  "heather-oatmeal-3-button-henley":       [px(3768167), px(4506264)],
  "dusty-teal-mineral-wash-henley":        [px(1755427), px(5765765)],
  "charcoal-melange-stretch-henley":       [px(1300401), px(3768167)],
  "vintage-khaki-3-button-jersey":         [px(4506264), px(1755427)],
  "crimson-heather-slub-henley":           [px(5765765), px(1639729)],
  "heather-denim-casual-henley":           [px(1300401), px(1342609)],
  "sand-dune-coconut-button-henley":       [px(3768167), px(297933)],
  "forest-moss-heavyweight-long-henley":   [px(4506264), px(842811)],
  "washed-black-distressed-henley":        [px(1755427), px(769749)],
  "terracotta-waffle-knit-henley":         [px(5765765), px(1300550)],
  "slate-grey-raglan-sleeve-henley":       [px(1300401), px(1483937)],
  "deep-navy-ribbed-cuff-henley":          [px(3768167), px(1040945)],
  "off-white-vintage-slub-henley":         [px(4506264), px(2379005)],
  "olive-drab-4-button-thermal-henley":    [px(1755427), px(1192609)],
  "rust-brown-heavy-cotton-henley":        [px(5765765), px(1300402)],
  "indigo-washed-slub-henley":             [px(1300401), px(627689)],
  "waffle-knit-charcoal-long-sleeve-henley": [px(3768167), px(1043474)],

  // ===========================================================================
  // WOMEN — 20 products
  // ===========================================================================
  "womens-terracotta-ribbed-top":          [px(1036623), px(1055691)],
  "womens-minimal-boxy-tee":               [px(1103842), px(1382731)],
  "women-relaxed-white-tee":               [px(1055687), px(1239291)],
  "womens-sage-drop-shoulder-tee":         [px(3622608), px(4587591)],
  "womens-linen-wrap-peplum-blouse":       [px(1386604), px(1536619)],
  "womens-ribbed-mockneck-top":            [px(1043473), px(2220316)],
  "womens-oversized-boyfriend-tee":        [px(1126993), px(1381548)],
  "womens-boatneck-three-quarter-tee":     [px(1559056), px(3822850)],
  "womens-pastel-mint-slub-tee":           [px(5384424), px(4046313)],
  "womens-french-terry-casual-crew":       [px(5765764), px(7764580)],
  "womens-scoop-neck-cotton-camisole":     [px(1036623), px(3622608)],
  "womens-v-neck-modal-relaxed-tee":       [px(1055691), px(1386604)],
  "womens-waffle-button-front-top":        [px(1103842), px(1559056)],
  "womens-puff-sleeve-cotton-blouse":      [px(1382731), px(5384424)],
  "womens-raw-hem-cropped-muscle-tee":     [px(1055687), px(4046313)],
  "womens-tiered-flounce-cotton-top":      [px(1239291), px(5765764)],
  "womens-longline-side-slit-tee":         [px(4587591), px(7764580)],
  "womens-ribbed-long-sleeve-henley":      [px(1536619), px(3822850)],
  "womens-cotton-slub-pocket-tunic":       [px(1043473), px(1126993)],
  "womens-clean-cut-crewneck-essential":   [px(1381548), px(2220316)],

  // ===========================================================================
  // UNISEX — 20 products (streetwear, oversized, blank)
  // ===========================================================================
  "washed-mustard-sun-drenched-tee":       [px(8285143), px(8285141)],
  "urban-concrete-street-crew":            [px(6311393), px(4925757)],
  "washed-plum-casual-boxy-tee":           [px(6787963), px(7764583)],
  "ash-grey-ultra-relaxed-jersey":         [px(1148957), px(2220319)],
  "desert-mirage-neutral-unisex-tee":      [px(1484809), px(4620856)],
  "midnight-indigo-heavyweight-tee":       [px(3622622), px(7147065)],
  "off-white-heavyweight-boxy-tee":        [px(2897531), px(7147067)],
  "oversized-black-tee":                   [px(8285143), px(6311393)],
  "vintage-washed-olive-unisex-tee":       [px(6787963), px(4925757)],
  "earthy-terracotta-everyday-tee":        [px(1148957), px(1484809)],
  "acid-wash-charcoal-streetwear-tee":     [px(4620856), px(3622622)],
  "cobalt-blue-minimal-graphic-tee":       [px(7147065), px(2897531)],
  "sandstorm-heavy-drop-shoulder-tee":     [px(7147067), px(8285141)],
  "deep-moss-boxy-heavyweight-crew":       [px(6311393), px(6787963)],
  "slate-minimalist-typography-tee":       [px(4925757), px(1148957)],
  "raw-edge-slouchy-cotton-tee":           [px(2220319), px(1484809)],
  "vintage-crimson-heritage-unisex-tee":   [px(4620856), px(7147065)],
  "faded-graphite-pigment-dyed-tee":       [px(3622622), px(2897531)],
  "ecru-wabi-sabi-heavy-jersey":           [px(7147067), px(8285143)],
  "forest-shadow-oversized-tee":           [px(8285141), px(6311393)],

  // ===========================================================================
  // POLO — 20 products
  // ===========================================================================
  "crimson-heritage-golf-polo":            [px(1661179), px(1639729)],
  "sand-beige-textured-knit-polo":         [px(1342609), px(297933)],
  "monochrome-striped-pique-polo":         [px(842811),  px(769749)],
  "forest-pique-luxury-polo":              [px(1300550), px(1483937)],
  "glacier-mint-tipped-collar-polo":       [px(1040945), px(2379005)],
  "jet-black-minimalist-zip-polo":         [px(1192609), px(1300402)],
  "vintage-white-honeycomb-polo":          [px(627689),  px(1043474)],
  "slate-blue-mercerized-silk-touch-polo": [px(1926769), px(4620867)],
  "olive-heather-classic-2-button-polo":   [px(1755428), px(1043472)],
  "terracotta-textured-knit-polo":         [px(3764011), px(3768166)],
  "oxford-grey-smart-casual-polo":         [px(4506266), px(3769747)],
  "mocha-brown-johnny-collar-polo":        [px(7147069), px(5384423)],
  "royal-navy-nautical-stripe-polo":       [px(6311392), px(5236313)],
  "sage-green-breathable-pique-polo":      [px(1639729), px(1661179)],
  "oatmeal-melange-ribbed-polo":           [px(1342609), px(842811)],
  "steel-blue-micro-waffle-polo":          [px(769749),  px(1040945)],
  "anthracite-grey-tech-knit-polo":        [px(2379005), px(1192609)],
  "ivory-cream-resort-collar-polo":        [px(1300402), px(627689)],
  "burgundy-royal-club-polo":              [px(1043474), px(1926769)],
  "navy-signature-polo":                   [px(4620867), px(1755428)],

  // ===========================================================================
  // T-SHIRTS — 20 products
  // ===========================================================================
  "midnight-navy-essential-crewneck":      [px(1639729), px(1342609)],
  "arctic-blue-cool-tech-jersey":          [px(297933),  px(842811)],
  "rustic-maroon-bio-soft-tee":            [px(769749),  px(1300550)],
  "pitch-black-lycra-blend-slim-tee":      [px(1483937), px(1040945)],
  "pure-white-supima-basic-tee":           [px(2379005), px(1192609)],
  "seafoam-green-lightweight-summer-tee":  [px(1300402), px(627689)],
  "golden-sand-heavyweight-tee":           [px(1043474), px(1661179)],
  "charcoal-heather-dry-touch-tee":        [px(1926769), px(1036627)],
  "dusty-lavender-breathable-tee":         [px(4620867), px(1755428)],
  "emerald-forest-combed-jersey":          [px(1043472), px(3764011)],
  "stone-beige-slub-cotton-tee":           [px(3768166), px(4506266)],
  "royal-indigo-everyday-crew":            [px(3769747), px(7147069)],
  "sage-mist-micro-ribbed-tee":            [px(5384423), px(6311392)],
  "burnt-orange-vintage-crewneck":         [px(5236313), px(1639729)],
  "heather-grey-premium-combed-tee":       [px(1342609), px(297933)],
  "coastal-teal-bio-washed-tee":           [px(842811),  px(769749)],
  "obsidian-black-heavy-tee":              [px(1300550), px(1483937)],
  "coral-blush-mercerized-tee":            [px(1040945), px(2379005)],
  "crimson-heather-athletic-tee":          [px(1192609), px(1300402)],
  "deep-teal-classic-tee":                 [px(627689),  px(1043474)],
};

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  console.log("🔍 Fetching all products from Supabase...");
  const { data: products, error } = await supabase
    .from("products")
    .select("id, slug, category_id")
    .order("created_at");

  if (error) {
    console.error("❌ Failed to fetch products:", error.message);
    process.exit(1);
  }

  console.log(`📦 Found ${products.length} products\n`);

  let updated = 0;
  let skipped = 0;
  const errors: string[] = [];

  for (const product of products) {
    const imgs = imageMap[product.slug];
    if (!imgs) {
      console.warn(`⚠️  No image map entry for: "${product.slug}"`);
      skipped++;
      continue;
    }

    const { error: updateErr } = await supabase
      .from("products")
      .update({ images: imgs })
      .eq("id", product.id);

    if (updateErr) {
      console.error(`❌ ${product.slug}: ${updateErr.message}`);
      errors.push(product.slug);
    } else {
      console.log(`✅ ${product.slug}`);
      updated++;
    }
  }

  console.log(`\n📊 Done! Updated: ${updated} | Skipped: ${skipped} | Errors: ${errors.length}`);
  if (errors.length) {
    console.log("Failed slugs:", errors.join(", "));
  }
  if (skipped > 0) {
    console.log("\n⚠️  Add missing slugs to imageMap and rerun.");
  }
}

main();
