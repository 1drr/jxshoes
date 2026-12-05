import { createClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!SUPABASE_URL) {
  throw new Error("NEXT_PUBLIC_SUPABASE_URL environment variable is required.");
}
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!SERVICE_KEY) {
  throw new Error("SUPABASE_SERVICE_ROLE_KEY environment variable is required.");
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY);

const DEMO_PRODUCTS = [
  // MEN
  {
    name: "Men's Classic Slate Chino Tee",
    slug: "mens-classic-slate-tee",
    category_slug: "men",
    description: "Premium 190 GSM ring-spun combed cotton tee crafted specifically for long humid Dhaka days. Bio-washed for a buttery soft handfeel with zero shrinkage.",
    price: 580,
    sale_price: 490,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Slate Grey", "Charcoal", "Black"],
    stock: 85,
    featured: true,
    photo_id: "photo-1521572267360-ee0c2909d518",
    fallback: "/images/p-henley-grey.jpg",
  },
  {
    name: "Forest Green Pique Polo for Men",
    slug: "mens-forest-green-polo",
    category_slug: "men",
    description: "Breathable honeycomb cotton knit with mother-of-pearl buttons and anti-curl ribbed collar. Designed for modern smart-casual versatility.",
    price: 920,
    sale_price: 799,
    sizes: ["M", "L", "XL", "XXL"],
    colors: ["Forest Green", "Dark Olive", "Navy"],
    stock: 60,
    featured: true,
    photo_id: "photo-1625910513413-562635cc922b",
    fallback: "/images/p-polo-navy.jpg",
  },
  {
    name: "Raw Hem Desert Henley",
    slug: "mens-raw-hem-desert-henley",
    category_slug: "men",
    description: "Textured waffle cotton jersey with antique metal buttons and rugged raw-stitched hem. Natural breathable drape that feels relaxed and effortless.",
    price: 820,
    sale_price: null,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Sand Beige", "Camel", "Off-White"],
    stock: 45,
    featured: false,
    photo_id: "photo-1503342217505-b0a15ec3261c",
    fallback: "/images/p-henley-grey.jpg",
  },

  // WOMEN
  {
    name: "Women's Sage Drop-Shoulder Tee",
    slug: "womens-sage-drop-shoulder-tee",
    category_slug: "women",
    description: "Ultra-soft 160 GSM modal-cotton blend designed for an effortless drape and all-day coolness. Relaxed sleeves with reinforced crew neckline.",
    price: 590,
    sale_price: 480,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Sage Green", "Dusty Rose", "Off-White"],
    stock: 75,
    featured: true,
    photo_id: "photo-1576995853123-5a10305d93c0",
    fallback: "/images/p-women-white.jpg",
  },
  {
    name: "Terracotta Ribbed Cotton Top",
    slug: "womens-terracotta-ribbed-top",
    category_slug: "women",
    description: "Form-flattering stretch ribbed cotton with minimal boat neckline and clean seam finishing. Pair effortlessly with linen trousers or relaxed denim.",
    price: 680,
    sale_price: 550,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Terracotta", "Mauve", "Black"],
    stock: 55,
    featured: true,
    photo_id: "photo-1503342394128-c104d54dba01",
    fallback: "/images/cat-women.jpg",
  },
  {
    name: "Women's Minimal Boxy Cropped Tee",
    slug: "womens-minimal-boxy-tee",
    category_slug: "women",
    description: "Modern boxy silhouette with relaxed armholes, crafted from 100% sustainable combed cotton. Pre-shrunk and exceptionally breathable.",
    price: 520,
    sale_price: null,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Lavender", "Milk White", "Baby Blue"],
    stock: 65,
    featured: false,
    photo_id: "photo-1554568218-0f1715e72254",
    fallback: "/images/p-women-white.jpg",
  },

  // UNISEX
  {
    name: "Vintage Washed Olive Unisex Tee",
    slug: "vintage-washed-olive-unisex-tee",
    category_slug: "unisex",
    description: "Pigment garment-dyed heavy 220 GSM cotton with lived-in softness and durable double-needle stitching. Built to last seasons without fading.",
    price: 690,
    sale_price: 580,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Olive Drab", "Faded Black", "Mustard"],
    stock: 110,
    featured: true,
    photo_id: "photo-1583743814966-8936f5b7be1a",
    fallback: "/images/p-oversized-black.jpg",
  },
  {
    name: "Off-White Heavyweight Boxy Tee",
    slug: "off-white-heavyweight-boxy-tee",
    category_slug: "unisex",
    description: "Structured streetwear cut in 240 GSM organic cotton. Dense, non-sheer, with clean architectural lines and relaxed drop shoulders.",
    price: 720,
    sale_price: 620,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Ecru", "Charcoal", "Navy"],
    stock: 90,
    featured: true,
    photo_id: "photo-1527719327859-c6ce80353573",
    fallback: "/images/cat-unisex.jpg",
  },
  {
    name: "Earthy Terracotta Everyday Unisex Tee",
    slug: "earthy-terracotta-everyday-tee",
    category_slug: "unisex",
    description: "Daily essential crewneck in warm earthy tone. Tailored in 180 GSM combed cotton with lycra neck ribbing that never bakes or sags.",
    price: 560,
    sale_price: null,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Terracotta", "Sand", "Ochre"],
    stock: 80,
    featured: false,
    photo_id: "photo-1529374255404-311a2a4f1fd9",
    fallback: "/images/p-tee-teal.jpg",
  },

  // T-SHIRTS
  {
    name: "Midnight Navy Essential Crewneck",
    slug: "midnight-navy-essential-crewneck",
    category_slug: "t-shirts",
    description: "100% combed cotton jersey with smooth lycra rib neckband that retains its shape wash after wash. The quintessential wardrobe foundation.",
    price: 520,
    sale_price: 440,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Navy Blue", "Deep Teal", "Charcoal"],
    stock: 120,
    featured: true,
    photo_id: "photo-1618354691438-25bc04584c23",
    fallback: "/images/p-polo-navy.jpg",
  },
  {
    name: "Pure White Supima Basic Tee",
    slug: "pure-white-supima-basic-tee",
    category_slug: "t-shirts",
    description: "Silky extra-long staple Supima-grade cotton. Crisp, bright white with zero translucency and silky cooling touch on sensitive skin.",
    price: 650,
    sale_price: 550,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Bright White", "Ivory"],
    stock: 140,
    featured: true,
    photo_id: "photo-1581655353564-df123a1eb820",
    fallback: "/images/p-women-white.jpg",
  },
  {
    name: "Crimson Heather Athletic Tee",
    slug: "crimson-heather-athletic-tee",
    category_slug: "t-shirts",
    description: "Lightweight melange cotton-poly blend offering natural moisture-wicking comfort for active urban lifestyle and daily commutes.",
    price: 550,
    sale_price: null,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Heather Crimson", "Heather Slate"],
    stock: 75,
    featured: false,
    photo_id: "photo-1576566588028-4147f3842f27",
    fallback: "/images/p-tee-teal.jpg",
  },

  // POLO
  {
    name: "Sand Beige Textured Knit Polo",
    slug: "sand-beige-textured-knit-polo",
    category_slug: "polo",
    description: "Open-weave knit polo with retro Johnny collar and tailored cuffs. Sophisticated resort-casual aesthetic made for smart Friday gatherings.",
    price: 1050,
    sale_price: 890,
    sizes: ["M", "L", "XL", "XXL"],
    colors: ["Sand Beige", "Pearl White"],
    stock: 45,
    featured: true,
    photo_id: "photo-1586363104862-3a5e2ab60d99",
    fallback: "/images/p-polo-navy.jpg",
  },
  {
    name: "Monochrome Striped Pique Polo",
    slug: "monochrome-striped-pique-polo",
    category_slug: "polo",
    description: "Fine micro-stripe pattern woven in 220 GSM combed cotton pique. Reinforced side vents with herringbone tape for uninhibited movement.",
    price: 980,
    sale_price: 850,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Black/White", "Navy/White"],
    stock: 55,
    featured: false,
    photo_id: "photo-1598033129183-c4f50c736f10",
    fallback: "/images/p-polo-navy.jpg",
  },
  {
    name: "Burgundy Royal Club Polo",
    slug: "burgundy-royal-club-polo",
    category_slug: "polo",
    description: "Deep wine hue in mercerized cotton for a subtle sheen and luxurious drape at formal-casual gatherings and evening dinners.",
    price: 950,
    sale_price: 790,
    sizes: ["M", "L", "XL", "XXL"],
    colors: ["Burgundy", "Dark Forest"],
    stock: 50,
    featured: true,
    photo_id: "photo-1618354691373-d851c5c3a990",
    fallback: "/images/p-polo-navy.jpg",
  },

  // HENLEY
  {
    name: "Waffle Knit Charcoal Long Sleeve Henley",
    slug: "waffle-knit-charcoal-long-sleeve-henley",
    category_slug: "henley",
    description: "Thermal waffle knit in 260 GSM breathable cotton. Ideal for breezy evenings and air-conditioned workspaces with ribbed cuffs.",
    price: 950,
    sale_price: 820,
    sizes: ["M", "L", "XL", "XXL"],
    colors: ["Charcoal", "Oatmeal", "Olive"],
    stock: 65,
    featured: true,
    photo_id: "photo-1620799140408-edc6dcb6d633",
    fallback: "/images/p-henley-grey.jpg",
  },
  {
    name: "Heather Oatmeal 3-Button Henley",
    slug: "heather-oatmeal-3-button-henley",
    category_slug: "henley",
    description: "Vintage-inspired melange jersey with real wood buttons and contrast neck tape. Timeless understated aesthetic tailored for everyday comfort.",
    price: 780,
    sale_price: 680,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Oatmeal", "Heather Grey"],
    stock: 70,
    featured: true,
    photo_id: "photo-1562157873-818bc0726f68",
    fallback: "/images/p-henley-mint.jpg",
  },
  {
    name: "Indigo Washed Slub Henley",
    slug: "indigo-washed-slub-henley",
    category_slug: "henley",
    description: "Unique slub yarn texture with deep indigo dye that subtly fades and patinas with every wear. Natural coconut husk buttons complete the piece.",
    price: 850,
    sale_price: null,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Indigo", "Vintage Black"],
    stock: 50,
    featured: false,
    photo_id: "photo-1512436991641-6745cdb1723f",
    fallback: "/images/p-henley-mint.jpg",
  },
];

async function seed() {
  console.log("Starting product seeding...");

  // 1. Fetch categories
  const { data: categories, error: catError } = await supabase.from("categories").select("id, slug");
  if (catError || !categories) {
    console.error("Failed to fetch categories:", catError);
    return;
  }
  const categoryMap = new Map(categories.map((c) => [c.slug, c.id]));

  const targetDir = path.join(process.cwd(), "public", "images", "products");
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  // 2. Process each product
  for (const item of DEMO_PRODUCTS) {
    const catId = categoryMap.get(item.category_slug);
    if (!catId) {
      console.warn(`Category slug not found: ${item.category_slug}`);
      continue;
    }

    const localFileName = `${item.slug}.jpg`;
    const localFilePath = path.join(targetDir, localFileName);
    const publicUrl = `/images/products/${localFileName}`;

    // Try downloading the photo
    if (!fs.existsSync(localFilePath)) {
      const unsplashUrl = `https://images.unsplash.com/${item.photo_id}?auto=format&fit=crop&w=800&q=80`;
      try {
        console.log(`Downloading image for ${item.name}...`);
        const res = await fetch(unsplashUrl, { signal: AbortSignal.timeout(10000) });
        if (res.ok) {
          const buffer = Buffer.from(await res.arrayBuffer());
          fs.writeFileSync(localFilePath, buffer);
          console.log(`Saved ${localFileName}`);
        } else {
          console.warn(`Unsplash returned ${res.status}, copying fallback...`);
          const fallbackSource = path.join(process.cwd(), "public", item.fallback.replace(/^\//, ""));
          fs.copyFileSync(fallbackSource, localFilePath);
        }
      } catch (err) {
        console.warn(`Error downloading for ${item.slug}, using fallback:`, (err as Error).message);
        const fallbackSource = path.join(process.cwd(), "public", item.fallback.replace(/^\//, ""));
        fs.copyFileSync(fallbackSource, localFilePath);
      }
    }

    // Check if product exists in Supabase
    const { data: existing } = await supabase
      .from("products")
      .select("id")
      .eq("slug", item.slug)
      .maybeSingle();

    const productPayload = {
      name: item.name,
      slug: item.slug,
      description: item.description,
      category_id: catId,
      price: item.price,
      sale_price: item.sale_price,
      sizes: item.sizes,
      colors: item.colors,
      images: [publicUrl],
      stock: item.stock,
      featured: item.featured,
      active: true,
    };

    if (existing) {
      console.log(`Updating existing product ${item.slug}...`);
      const { error: updateErr } = await supabase
        .from("products")
        .update(productPayload)
        .eq("id", existing.id);
      if (updateErr) console.error(`Update error for ${item.slug}:`, updateErr);
    } else {
      console.log(`Inserting product ${item.slug}...`);
      const { error: insertErr } = await supabase
        .from("products")
        .insert(productPayload);
      if (insertErr) console.error(`Insert error for ${item.slug}:`, insertErr);
    }
  }

  // Verify total count
  const { data: totalProducts } = await supabase.from("products").select("id, name, slug, category_id");
  console.log(`Seeding complete! Total active products now: ${totalProducts?.length}`);
}

seed();
