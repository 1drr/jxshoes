import { createClient } from "@supabase/supabase-js";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!SUPABASE_URL) {
  throw new Error("NEXT_PUBLIC_SUPABASE_URL environment variable is required.");
}
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!SERVICE_KEY) {
  throw new Error("SUPABASE_SERVICE_ROLE_KEY environment variable is required.");
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY);

interface ProductInput {
  name: string;
  slug: string;
  category_slug: string;
  description: string;
  price: number;
  sale_price: number | null;
  sizes: string[];
  colors: string[];
  stock: number;
  featured: boolean;
  images: string[];
}

// 20 Products per category (6 categories = 120 products)
const ALL_PRODUCTS: ProductInput[] = [
  // ==========================================
  // 1. MEN (20 Products)
  // ==========================================
  {
    name: "Men's Classic Slate Chino Tee",
    slug: "mens-classic-slate-tee",
    category_slug: "men",
    description: `Premium 190 GSM ring-spun combed cotton tee crafted specifically for long humid Dhaka days. Bio-washed for a buttery soft handfeel with zero shrinkage.\n\n• Fabric: 100% Combed Cotton, 190 GSM\n• Fit: Modern Regular Fit\n• Care: Machine wash cold, tumble dry low\n\nCustomer Feedback:\n★ "Super comfortable for daily wear, collar stays firm." – Tanvir A., Dhaka\n★ "Perfect fit around shoulders and chest." – Sakib R., Banani`,
    price: 580,
    sale_price: 490,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Slate Grey", "Charcoal", "Black"],
    stock: 85,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Forest Green Pique Polo for Men",
    slug: "mens-forest-green-polo",
    category_slug: "men",
    description: `Breathable honeycomb cotton knit with mother-of-pearl buttons and anti-curl ribbed collar. Designed for modern smart-casual versatility.\n\n• Fabric: 210 GSM Combed Cotton Pique\n• Fit: Smart Tailored Fit\n• Care: Gentle machine wash, dry flat\n\nCustomer Feedback:\n★ "The shade of green is rich and classy." – Fahim U., Chattogram\n★ "Premium feel, doesn't fade after washes." – Asif K., Sylhet`,
    price: 920,
    sale_price: 799,
    sizes: ["M", "L", "XL", "XXL"],
    colors: ["Forest Green", "Dark Olive", "Navy"],
    stock: 60,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1625910513413-562635cc922b?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Raw Hem Desert Henley",
    slug: "mens-raw-hem-desert-henley",
    category_slug: "men",
    description: `Textured waffle cotton jersey with antique metal buttons and rugged raw-stitched hem. Natural breathable drape that feels relaxed and effortless.\n\n• Fabric: 230 GSM Waffle Knit Cotton\n• Fit: Relaxed Casual\n• Care: Wash cold, do not bleach\n\nCustomer Feedback:\n★ "Rugged vintage look and extremely soft." – Imran H., Uttara\n★ "Great texture and lightweight feel." – Nabil M., Dhanmondi`,
    price: 820,
    sale_price: null,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Sand Beige", "Camel", "Off-White"],
    stock: 45,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Men Grey Henley Classic",
    slug: "men-grey-henley",
    category_slug: "men",
    description: `Everyday staple 3-button placket henley featuring stretch cotton-lycra blend for maximum flexibility.\n\n• Fabric: 95% Cotton, 5% Lycra (195 GSM)\n• Fit: Athletic Fit\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Very comfortable around biceps and neck." – Rashed C., Dhaka\n★ "Minimal and stylish." – Tareq B., Gazipur`,
    price: 800,
    sale_price: 690,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Heather Grey", "Charcoal", "Jet Black"],
    stock: 70,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Men's Urban Linen Relaxed Shirt",
    slug: "mens-urban-linen-relaxed-shirt",
    category_slug: "men",
    description: `Lightweight pure linen casual button-up shirt crafted for warm tropical seasons. Pre-washed for a soft breezy drape.\n\n• Fabric: 100% Breathable European Linen\n• Fit: Relaxed Casual\n• Care: Hand or gentle machine wash\n\nCustomer Feedback:\n★ "Incredibly cool fabric for Dhaka heat." – Mahir F., Gulshan\n★ "Effortlessly elegant shirt." – Ziyad M., Banani`,
    price: 1350,
    sale_price: 1150,
    sizes: ["M", "L", "XL", "XXL"],
    colors: ["Sky Blue", "Off White", "Olive"],
    stock: 50,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Heavyweight Boxy Graphic Tee",
    slug: "mens-heavyweight-boxy-graphic-tee",
    category_slug: "men",
    description: `Drop-shoulder heavyweight 240 GSM streetwear cotton tee with high-density subtle chest typography.\n\n• Fabric: 240 GSM Heavy Cotton Jersey\n• Fit: Boxy Streetwear Cut\n• Care: Wash inside out, line dry\n\nCustomer Feedback:\n★ "Thick quality cotton, holds its shape nicely." – Ayman S., Mirpur\n★ "Awesome modern streetwear silhouette." – Farhan T., Bashundhara`,
    price: 750,
    sale_price: 650,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Faded Black", "Bone White"],
    stock: 65,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Men's Oxford Utility Button-Down",
    slug: "mens-oxford-utility-button-down",
    category_slug: "men",
    description: `Classic basket-weave Oxford cotton tailored shirt with twin chest patch pockets and horn buttons.\n\n• Fabric: 100% Combed Oxford Cotton\n• Fit: Standard Regular\n• Care: Iron on medium heat, wash cold\n\nCustomer Feedback:\n★ "Sturdy weave with crisp finish." – Zubair K., Dhaka\n★ "Perfect for both office and casual weekends." – Sajid P., Mohakhali`,
    price: 1250,
    sale_price: 1050,
    sizes: ["M", "L", "XL", "XXL"],
    colors: ["Classic White", "Oxford Blue", "Dusty Pink"],
    stock: 45,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Minimalist Indigo Slub Crew",
    slug: "mens-minimalist-indigo-slub-crew",
    category_slug: "men",
    description: `Hand-dyed indigo slub yarn giving each t-shirt a one-of-a-kind natural variation that gracefully patinas over time.\n\n• Fabric: 180 GSM Pure Slub Cotton\n• Fit: Tailored Regular\n• Care: Wash with similar colors\n\nCustomer Feedback:\n★ "Texture is amazing, natural indigo look." – Faisal M., Sylhet\n★ "Very soft on skin." – Jamil H., Khulna`,
    price: 680,
    sale_price: 590,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Indigo Blue", "Faded Denim"],
    stock: 80,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1618354691438-25bc04584c23?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Textured Knit Resort Polo",
    slug: "mens-textured-knit-resort-polo",
    category_slug: "men",
    description: `Open-stitch retro-inspired knit polo with structured collar and ribbed cuffs. Cool, airy, and effortlessly sophisticated.\n\n• Fabric: 100% Breathable Knit Cotton\n• Fit: Relaxed\n• Care: Flat dry recommended\n\nCustomer Feedback:\n★ "Looks like a luxury designer piece." – Arham B., Dhaka\n★ "Perfect for weekend dinners." – Shihab N., Gulshan`,
    price: 1100,
    sale_price: 950,
    sizes: ["M", "L", "XL", "XXL"],
    colors: ["Sand Beige", "Navy Blue", "Sage Green"],
    stock: 55,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1625910513413-562635cc922b?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Men's Athletic Dry-Touch Crewneck",
    slug: "mens-athletic-dry-touch-crewneck",
    category_slug: "men",
    description: `Engineered performance t-shirt with active moisture management and anti-odor antimicrobial finish.\n\n• Fabric: 92% Micro-Poly, 8% Spandex\n• Fit: Slim Performance Fit\n• Care: Quick dry, machine wash warm\n\nCustomer Feedback:\n★ "Great for gym and morning runs." – Rayhan S., Dhanmondi\n★ "Super lightweight and sweat-wicking." – Nafis I., Dhaka`,
    price: 620,
    sale_price: 520,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Gunmetal Grey", "Deep Navy", "Pure Black"],
    stock: 95,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Men's French Terry Pullover",
    slug: "mens-french-terry-pullover",
    category_slug: "men",
    description: `Mid-weight French Terry cotton crew pullover with looped interior for natural temperature regulation in air-conditioned spaces.\n\n• Fabric: 280 GSM Unbrushed French Terry\n• Fit: Relaxed Comfort Fit\n• Care: Gentle machine wash\n\nCustomer Feedback:\n★ "Cozy without being too hot." – Mehedi H., Uttara\n★ "High quality stitching and ribbing." – Anik D., Barishal`,
    price: 1150,
    sale_price: 990,
    sizes: ["M", "L", "XL", "XXL"],
    colors: ["Heather Charcoal", "Oatmeal", "Forest Green"],
    stock: 40,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Mercerized Luxury Cotton Tee",
    slug: "mens-mercerized-luxury-cotton-tee",
    category_slug: "men",
    description: `Double-mercerized extra long staple cotton providing a subtle silk-like luster and exceptional color fastness.\n\n• Fabric: 100% Double-Mercerized Giza Cotton\n• Fit: Tailored Slim Fit\n• Care: Dry clean or cold delicate wash\n\nCustomer Feedback:\n★ "Feels like pure silk on skin." – Tariqul Z., Dhaka\n★ "The best premium tee I own." – Hasan M., Gulshan`,
    price: 890,
    sale_price: 760,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Midnight Black", "Snow White", "Royal Navy"],
    stock: 60,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1618354691438-25bc04584c23?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Men's Cargo Pocket Casual Tee",
    slug: "mens-cargo-pocket-casual-tee",
    category_slug: "men",
    description: `Urban utilitarian crewneck with a tonal ripstop chest pocket and reinforced shoulder tape.\n\n• Fabric: 200 GSM Heavy Combed Cotton\n• Fit: Regular Boxy\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Functional pocket and sturdy cotton." – Shakil R., Rampura\n★ "Great casual street vibe." – Touhid B., Rajshahi`,
    price: 650,
    sale_price: 560,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Khaki Olive", "Ash Black"],
    stock: 75,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Men's Vintage Wash Denim Overshirt",
    slug: "mens-vintage-wash-denim-overshirt",
    category_slug: "men",
    description: `Medium weight 7 oz washed denim overshirt with antique metal snaps and double chest pockets.\n\n• Fabric: 100% Washed Cotton Denim\n• Fit: Layering Fit\n• Care: Wash cold, hang dry\n\nCustomer Feedback:\n★ "Perfect for layering over a white tee." – Sabbir K., Dhaka\n★ "Rugged, durable, looks great open." – Munir A., Mymensingh`,
    price: 1450,
    sale_price: 1250,
    sizes: ["M", "L", "XL", "XXL"],
    colors: ["Faded Stonewash", "Dark Indigo"],
    stock: 35,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Washed Mineral Crewneck Tee",
    slug: "mens-washed-mineral-crewneck-tee",
    category_slug: "men",
    description: `Mineral wash technique creates a gentle sun-faded patina on heavy 210 GSM carded jersey.\n\n• Fabric: 100% Mineral Washed Cotton\n• Fit: Relaxed Casual\n• Care: Machine wash inside out\n\nCustomer Feedback:\n★ "Unique vintage color tone." – Emon S., Dhaka\n★ "Doesn't shrink, very soft." – Tanmoy C., Bogura`,
    price: 690,
    sale_price: null,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Mineral Charcoal", "Dusty Sage", "Rust"],
    stock: 65,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Men's Long Sleeve Waffle Thermal",
    slug: "mens-long-sleeve-waffle-thermal",
    category_slug: "men",
    description: `Deep grid waffle pattern traps warmth while letting moisture escape naturally. Ribbed cuffs and neckband.\n\n• Fabric: 240 GSM Waffle Cotton\n• Fit: Standard Fit\n• Care: Warm machine wash\n\nCustomer Feedback:\n★ "Essential winter layering piece." – Asaduz Z., Dhaka\n★ "Extremely warm and breathable." – Arif R., Rangpur`,
    price: 890,
    sale_price: 780,
    sizes: ["M", "L", "XL", "XXL"],
    colors: ["Oatmeal Heather", "Black", "Olive"],
    stock: 50,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Classic Striped Boatneck Tee",
    slug: "mens-classic-striped-boatneck-tee",
    category_slug: "men",
    description: `Breton naval inspired nautical horizontal stripe tee woven from yarn-dyed combed cotton.\n\n• Fabric: 200 GSM Yarn-Dyed Cotton\n• Fit: Clean Tailored\n• Care: Wash cold, shape while wet\n\nCustomer Feedback:\n★ "Crisp maritime style." – Shovon H., Chattogram\n★ "Heavy fabric that doesn't twist after wash." – Biplob N., Dhaka`,
    price: 720,
    sale_price: 630,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Navy/White Stripe", "Black/Ecru Stripe"],
    stock: 70,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Men's Everyday Ribbed Tank",
    slug: "mens-everyday-ribbed-tank",
    category_slug: "men",
    description: `100% 2x2 ribbed combed cotton athletic tank designed for lounging, gym, or base layer comfort.\n\n• Fabric: 2x2 Stretch Cotton Rib\n• Fit: Athletic Body-Conscious\n• Care: Machine wash warm\n\nCustomer Feedback:\n★ "Breathable and stretchable." – Mahbubur R., Dhaka\n★ "Perfect undershirt for summer." – Jahidul I., Narayanganj`,
    price: 390,
    sale_price: 330,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Crisp White", "Charcoal Black", "Heather Grey"],
    stock: 120,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Men's Raglan Contrast Sleeve Tee",
    slug: "mens-raglan-contrast-sleeve-tee",
    category_slug: "men",
    description: `Baseball inspired raglan sleeve construction with contrast collar and sleeves for freedom of shoulder movement.\n\n• Fabric: 180 GSM Ring-Spun Cotton\n• Fit: Sport Casual\n• Care: Wash cold, tumble dry low\n\nCustomer Feedback:\n★ "Classic baseball aesthetic." – Alvi K., Dhaka\n★ "Very comfortable cut." – Tanveer J., Cumilla`,
    price: 590,
    sale_price: 499,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["White/Navy", "Heather/Black"],
    stock: 85,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Men's Heritage Indigo Chambray Shirt",
    slug: "mens-heritage-indigo-chambray-shirt",
    category_slug: "men",
    description: `Plain-weave lightweight chambray shirt with contrast white selvedge detail and authentic pearlised buttons.\n\n• Fabric: 100% Pure Indigo Chambray\n• Fit: Tailored Casual\n• Care: Cold wash, air dry\n\nCustomer Feedback:\n★ "Subtle denim look without the weight." – Nadim A., Dhaka\n★ "Excellent stitching craftsmanship." – Kamrul H., Sylhet`,
    price: 1390,
    sale_price: 1190,
    sizes: ["M", "L", "XL", "XXL"],
    colors: ["Light Chambray", "Dark Wash Chambray"],
    stock: 40,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=1000&q=80"
    ]
  },

  // ==========================================
  // 2. WOMEN (20 Products)
  // ==========================================
  {
    name: "Women's Sage Drop-Shoulder Tee",
    slug: "womens-sage-drop-shoulder-tee",
    category_slug: "women",
    description: `Ultra-soft 160 GSM modal-cotton blend designed for an effortless drape and all-day coolness. Relaxed sleeves with reinforced crew neckline.\n\n• Fabric: 60% Modal, 40% Combed Cotton\n• Fit: Relaxed Drop-Shoulder\n• Care: Gentle machine wash cold\n\nCustomer Feedback:\n★ "The modal softness is out of this world." – Tasnim R., Banani\n★ "Very flattering drape, highly recommend." – Nadia H., Dhanmondi`,
    price: 590,
    sale_price: 480,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Sage Green", "Dusty Rose", "Off-White"],
    stock: 75,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1503342394128-c104d54dba01?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Terracotta Ribbed Cotton Top",
    slug: "womens-terracotta-ribbed-top",
    category_slug: "women",
    description: `Form-flattering stretch ribbed cotton with minimal boat neckline and clean seam finishing. Pair effortlessly with linen trousers or relaxed denim.\n\n• Fabric: 95% Ribbed Cotton, 5% Elastane\n• Fit: Fitted Stretch\n• Care: Cold wash, dry flat\n\nCustomer Feedback:\n★ "Rich terracotta color, fits like a glove." – Sharmin A., Gulshan\n★ "Perfect stretch and breathable fabric." – Anika T., Uttara`,
    price: 680,
    sale_price: 550,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Terracotta", "Mauve", "Black"],
    stock: 55,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1503342394128-c104d54dba01?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1554568218-0f1715e72254?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Women's Minimal Boxy Cropped Tee",
    slug: "womens-minimal-boxy-tee",
    category_slug: "women",
    description: `Modern boxy silhouette with relaxed armholes, crafted from 100% sustainable combed cotton. Pre-shrunk and exceptionally breathable.\n\n• Fabric: 100% Organic Combed Cotton (180 GSM)\n• Fit: Boxy Cropped\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Hits right at the waistline, great with high-rise jeans." – Faria N., Dhaka\n★ "Minimal and stylish silhouette." – Rumana M., Chattogram`,
    price: 520,
    sale_price: null,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Lavender", "Milk White", "Baby Blue"],
    stock: 65,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1554568218-0f1715e72254?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Women Relaxed White Tee",
    slug: "women-relaxed-white-tee",
    category_slug: "women",
    description: `The holy grail white tee that is completely non-see-through. Premium 200 GSM ring-spun cotton that feels sturdy yet airy.\n\n• Fabric: 200 GSM Premium Combed Cotton\n• Fit: Relaxed Casual\n• Care: Machine wash cold with whites\n\nCustomer Feedback:\n★ "Finally a white tee that isn't sheer!" – Mehnaz K., Dhanmondi\n★ "Perfect neckline, does not stretch out." – Sadia P., Dhaka`,
    price: 500,
    sale_price: null,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Optical White", "Cream"],
    stock: 90,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1503342394128-c104d54dba01?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Women's Linen Wrap Peplum Blouse",
    slug: "womens-linen-wrap-peplum-blouse",
    category_slug: "women",
    description: `Tie-waist pure linen wrap blouse featuring gentle flutter sleeves and a graceful V-neckline.\n\n• Fabric: 100% Washed Linen\n• Fit: Adjustable Wrap Fit\n• Care: Hand wash cold, hang dry\n\nCustomer Feedback:\n★ "Extremely flattering on every body type." – Samira B., Gulshan\n★ "Breathable linen, looks very expensive." – Zeenat Q., Dhaka`,
    price: 1250,
    sale_price: 1050,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Oatmeal Beige", "Dusty Coral", "Olive"],
    stock: 45,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Women's Ribbed Mockneck Top",
    slug: "womens-ribbed-mockneck-top",
    category_slug: "women",
    description: `Sophisticated mockneck top crafted in micro-ribbed modal jersey. Beautiful sleek silhouette for workwear or evening casuals.\n\n• Fabric: 90% Rayon Modal, 10% Spandex\n• Fit: Body-Hugging Stretch\n• Care: Gentle cold cycle\n\nCustomer Feedback:\n★ "Looks great under a blazer." – Afsana N., Mohakhali\n★ "Fabric is so smooth and silky." – Shama R., Dhaka`,
    price: 720,
    sale_price: 620,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Midnight Black", "Almond", "Deep Plum"],
    stock: 60,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1503342394128-c104d54dba01?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1554568218-0f1715e72254?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Women's Oversized Boyfriend Cotton Tee",
    slug: "womens-oversized-boyfriend-tee",
    category_slug: "women",
    description: `Slouchy relaxed silhouette cut with wide sleeves and reinforced ribbed neckband. Everyday effortless aesthetic.\n\n• Fabric: 100% Combed Cotton (190 GSM)\n• Fit: Oversized Slouchy\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "The exact slouchy boyfriend fit I wanted." – Rida T., Uttara\n★ "Super cozy for lounging or going out." – Nusrat H., Banani`,
    price: 580,
    sale_price: 490,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Heather Grey", "Muted Charcoal", "Faded Denim"],
    stock: 80,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Women's Boatneck 3/4th Sleeve Tee",
    slug: "womens-boatneck-three-quarter-tee",
    category_slug: "women",
    description: `Elegant wide boat neckline with tailored 3/4th length sleeves. Made from smooth interlocking combed cotton.\n\n• Fabric: 100% Interlock Combed Cotton (200 GSM)\n• Fit: Tailored Clean\n• Care: Machine wash cold, low iron\n\nCustomer Feedback:\n★ "The boatneck cut gives an instant chic touch." – Farzana I., Dhaka\n★ "High quality thick fabric." – Moushumi S., Sylhet`,
    price: 650,
    sale_price: 560,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Navy / White Stripe", "Pure Black", "Dusty Olive"],
    stock: 70,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1503342394128-c104d54dba01?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Women's Pastel Mint Slub Tee",
    slug: "womens-pastel-mint-slub-tee",
    category_slug: "women",
    description: `Refreshing pastel mint cotton with gentle slub variations. Ultra-lightweight and naturally cooling on warm sunny days.\n\n• Fabric: 100% Slub Cotton (150 GSM)\n• Fit: Relaxed Fit\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Such a soothing mint color." – Munira K., Barishal\n★ "So light you barely feel you're wearing it." – Tahmina F., Dhaka`,
    price: 520,
    sale_price: null,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Pastel Mint", "Lilac", "Soft Peach"],
    stock: 85,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1554568218-0f1715e72254?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Women's French Terry Casual Crew",
    slug: "womens-french-terry-casual-crew",
    category_slug: "women",
    description: `Lightweight cotton loopback French terry sweatshirt with raglan shoulders and ribbed cuffs.\n\n• Fabric: 260 GSM French Terry Cotton\n• Fit: Comfort Relaxed\n• Care: Gentle wash, do not tumble dry hot\n\nCustomer Feedback:\n★ "Perfect for movie nights and breezy evenings." – Sanjida A., Dhaka\n★ "Soft loops inside, very cozy." – Ananya D., Chattogram`,
    price: 980,
    sale_price: 850,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Oatmeal Heather", "Blush Pink", "Sage"],
    stock: 50,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1503342394128-c104d54dba01?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Women's Scoop Neck Cotton Camisole",
    slug: "womens-scoop-neck-cotton-camisole",
    category_slug: "women",
    description: `Essential layering cami featuring adjustable slim straps and a double-lined chest panel for maximum modesty.\n\n• Fabric: 95% Combed Cotton, 5% Spandex\n• Fit: Snug Layering Fit\n• Care: Machine wash delicate\n\nCustomer Feedback:\n★ "Doesn't slip or ride up." – Sabrina J., Dhaka\n★ "Double-layered front is a game changer." – Parveen K., Khulna`,
    price: 380,
    sale_price: 320,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Classic White", "Nude Beige", "Jet Black"],
    stock: 110,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1503342394128-c104d54dba01?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1554568218-0f1715e72254?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Women's V-Neck Modal Relaxed Tee",
    slug: "womens-v-neck-modal-relaxed-tee",
    category_slug: "women",
    description: `Moderate V-neckline tailored with silky modal fibers that provide a fluid, elegant drape and natural cooling.\n\n• Fabric: 65% Lenzing Modal, 35% Cotton\n• Fit: Fluid Relaxed\n• Care: Cold wash, line dry in shade\n\nCustomer Feedback:\n★ "Drapes gracefully over waist and hips." – Fahmida R., Dhanmondi\n★ "Silky handfeel that stays soft." – Nahid B., Rajshahi`,
    price: 620,
    sale_price: 520,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Dusty Mauve", "Ivory White", "Charcoal"],
    stock: 75,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Women's Waffle Button-Front Top",
    slug: "womens-waffle-button-front-top",
    category_slug: "women",
    description: `Cozy honeycomb waffle knit featuring faux horn buttons down the front and raw edge cuffs.\n\n• Fabric: 100% Cotton Waffle (220 GSM)\n• Fit: Relaxed Casual\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Cutest button detailing." – Tania M., Dhaka\n★ "Lightweight but keeps the chill away." – Shaila E., Sylhet`,
    price: 780,
    sale_price: 680,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Almond Cream", "Terracotta", "Sage"],
    stock: 60,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1503342394128-c104d54dba01?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Women's Puff-Sleeve Cotton Blouse",
    slug: "womens-puff-sleeve-cotton-blouse",
    category_slug: "women",
    description: `Subtle structured gathered puff sleeves on an otherwise minimal cotton body. Ideal for elevated casual wear.\n\n• Fabric: 100% Combed Cotton Poplin & Jersey\n• Fit: Regular Clean Fit\n• Care: Gentle machine wash, light iron\n\nCustomer Feedback:\n★ "Sleeves have the perfect modest puff." – Nabila S., Gulshan\n★ "Received so many compliments at work!" – Lamia K., Dhaka`,
    price: 850,
    sale_price: 720,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Crisp White", "Powder Blue", "Jet Black"],
    stock: 55,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1554568218-0f1715e72254?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Women's Raw Hem Cropped Muscle Tee",
    slug: "womens-raw-hem-cropped-muscle-tee",
    category_slug: "women",
    description: `Sleeveless muscle silhouette with clean padded shoulder accents and an unfinished raw hemline.\n\n• Fabric: 100% Heavy Combed Cotton (200 GSM)\n• Fit: Boxy Muscle Silhouette\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "The shoulder pads give such a sharp look." – Mahira T., Banani\n★ "High quality streetwear top." – Ayesha D., Dhaka`,
    price: 590,
    sale_price: null,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Faded Olive", "Washed Black", "Ecru"],
    stock: 65,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1503342394128-c104d54dba01?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1554568218-0f1715e72254?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Women's Tiered Flounce Cotton Top",
    slug: "womens-tiered-flounce-cotton-top",
    category_slug: "women",
    description: `Breezy tiered babydoll silhouette crafted from fine cotton cambric with keyhole back closure.\n\n• Fabric: 100% Breathable Cotton Cambric\n• Fit: Flounce A-Line\n• Care: Hand wash cold, hang dry\n\nCustomer Feedback:\n★ "So airy and pretty for sunny outings." – Sumaiya H., Dhaka\n★ "Doesn't stick to body in humidity." – Razia N., Bogura`,
    price: 920,
    sale_price: 790,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Soft Lemon", "Sky Blue", "White"],
    stock: 45,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Women's Longline Side-Slit Tee",
    slug: "womens-longline-side-slit-tee",
    category_slug: "women",
    description: `Modest longline length with dramatic high side slits for easy pocket access and fluid motion.\n\n• Fabric: 180 GSM Ring-Spun Cotton\n• Fit: Longline Relaxed\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Great modest length with leggings or jeans." – Naznin B., Mirpur\n★ "Side slits make walking super easy." – Shireen A., Dhaka`,
    price: 640,
    sale_price: 550,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Charcoal Grey", "Olive Green", "Maroon"],
    stock: 70,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1503342394128-c104d54dba01?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Women's Ribbed Long Sleeve Henley",
    slug: "womens-ribbed-long-sleeve-henley",
    category_slug: "women",
    description: `Feminine slim-fit henley with delicate mother-of-pearl snaps and ultra-soft rib-knit texture.\n\n• Fabric: 95% Combed Cotton, 5% Spandex\n• Fit: Fitted Stretch Henley\n• Care: Cold wash, reshape damp\n\nCustomer Feedback:\n★ "Very soft snaps, fits comfortably." – Bushra K., Dhaka\n★ "Perfect for mild winter mornings." – Afia J., Cumilla`,
    price: 790,
    sale_price: 680,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Rose Quartz", "Heather Grey", "Ivory"],
    stock: 60,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1554568218-0f1715e72254?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Women's Cotton Slub Pocket Tunic",
    slug: "womens-cotton-slub-pocket-tunic",
    category_slug: "women",
    description: `Relaxed tunic length top with subtle textured yarn and dual concealed front pockets.\n\n• Fabric: 100% Cotton Slub (170 GSM)\n• Fit: Comfort Tunic\n• Care: Gentle wash cold\n\nCustomer Feedback:\n★ "Love the hidden pockets!" – Jannatul M., Dhaka\n★ "Easy breezy everyday tunic." – Rehana P., Rajshahi`,
    price: 750,
    sale_price: null,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Dusty Ochre", "Navy", "Teal"],
    stock: 55,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1503342394128-c104d54dba01?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Women's Clean Cut Crewneck Essential",
    slug: "womens-clean-cut-crewneck-essential",
    category_slug: "women",
    description: `Tailored feminine basic crew tee made from combed compact cotton that resists pilling and twisting.\n\n• Fabric: 100% Compact Yarn Cotton (180 GSM)\n• Fit: Standard Feminine Fit\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "No pilling even after months of wash." – Marjan T., Dhaka\n★ "Staple essential for every wardrobe." – Ishrat B., Chattogram`,
    price: 490,
    sale_price: 420,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Jet Black", "Crisp White", "Burgundy"],
    stock: 100,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1554568218-0f1715e72254?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1576995853123-5a10305d93c0?auto=format&fit=crop&w=1000&q=80"
    ]
  },

  // ==========================================
  // 3. UNISEX (20 Products)
  // ==========================================
  {
    name: "Oversized Black Tee",
    slug: "oversized-black-tee",
    category_slug: "unisex",
    description: `The signature streetwear staple. Cut wide through the chest with lowered shoulder seams in dense 220 GSM jet black cotton.\n\n• Fabric: 220 GSM Heavy Combed Cotton\n• Fit: Modern Boxy Oversized\n• Care: Wash cold inside out\n\nCustomer Feedback:\n★ "Deep jet black color that stays true." – Abrar K., Dhaka\n★ "Perfect drape, looks great on both men and women." – Zerin F., Dhanmondi`,
    price: 650,
    sale_price: 550,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Pitch Black", "Washed Charcoal"],
    stock: 120,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Vintage Washed Olive Unisex Tee",
    slug: "vintage-washed-olive-unisex-tee",
    category_slug: "unisex",
    description: `Pigment garment-dyed heavy 220 GSM cotton with lived-in softness and durable double-needle stitching. Built to last seasons without fading.\n\n• Fabric: 100% Pigment Dyed Cotton (220 GSM)\n• Fit: Relaxed Casual\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Unique earthy olive tone." – Salman H., Uttara\n★ "Heavy fabric that drapes effortlessly." – Tanha P., Gulshan`,
    price: 690,
    sale_price: 580,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Olive Drab", "Faded Black", "Mustard"],
    stock: 110,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1527719327859-c6ce80353573?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Off-White Heavyweight Boxy Tee",
    slug: "off-white-heavyweight-boxy-tee",
    category_slug: "unisex",
    description: `Structured streetwear cut in 240 GSM organic cotton. Dense, non-sheer, with clean architectural lines and relaxed drop shoulders.\n\n• Fabric: 240 GSM Organic Cotton Jersey\n• Fit: Structural Boxy\n• Care: Machine wash cold, dry flat\n\nCustomer Feedback:\n★ "Architectural cut, very clean lines." – Farhan Q., Dhaka\n★ "Extremely premium weight." – Maya N., Banani`,
    price: 720,
    sale_price: 620,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Ecru", "Charcoal", "Navy"],
    stock: 90,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1527719327859-c6ce80353573?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1529374255404-311a2a4f1fd9?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Earthy Terracotta Everyday Unisex Tee",
    slug: "earthy-terracotta-everyday-tee",
    category_slug: "unisex",
    description: `Daily essential crewneck in warm earthy tone. Tailored in 180 GSM combed cotton with lycra neck ribbing that never bakes or sags.\n\n• Fabric: 180 GSM Ring-Spun Combed Cotton\n• Fit: Regular Unisex\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Warm grounding color." – Shanto R., Dhaka\n★ "Lycra ribbing keeps neckline crisp." – Labiba H., Chattogram`,
    price: 560,
    sale_price: null,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Terracotta", "Sand", "Ochre"],
    stock: 80,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1529374255404-311a2a4f1fd9?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Acid Wash Charcoal Streetwear Tee",
    slug: "acid-wash-charcoal-streetwear-tee",
    category_slug: "unisex",
    description: `Subtle acid wash treatment giving marble-like texturing across dense combed cotton jersey.\n\n• Fabric: 210 GSM Acid-Washed Cotton\n• Fit: Oversized Streetwear\n• Care: Wash inside out cold\n\nCustomer Feedback:\n★ "Sick texture, very grunge-clean." – Rifat A., Mirpur\n★ "Subtle effect that isn't overdone." – Nishat B., Dhaka`,
    price: 680,
    sale_price: 590,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Acid Charcoal", "Acid Olive"],
    stock: 75,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Cobalt Blue Minimal Graphic Tee",
    slug: "cobalt-blue-minimal-graphic-tee",
    category_slug: "unisex",
    description: `Electric cobalt blue tone printed with clean high-density architectural coordinates across the back.\n\n• Fabric: 190 GSM Combed Cotton\n• Fit: Relaxed Casual\n• Care: Iron on reverse side\n\nCustomer Feedback:\n★ "Electrifying blue color." – Tanvir S., Dhaka\n★ "Back graphic is super minimal and clean." – Naima K., Sylhet`,
    price: 640,
    sale_price: 540,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Cobalt Blue", "Jet Black"],
    stock: 70,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1618354691438-25bc04584c23?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Sandstorm Heavy Drop-Shoulder Tee",
    slug: "sandstorm-heavy-drop-shoulder-tee",
    category_slug: "unisex",
    description: `Muted dune sand shade with extended arm length and boxy torso. Ideal for neutral tone matching.\n\n• Fabric: 230 GSM Heavy Cotton\n• Fit: Drop-Shoulder Boxy\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "The perfect neutral tee." – Ashiqur R., Dhaka\n★ "Heavyweight luxury feel." – Samia N., Dhanmondi`,
    price: 700,
    sale_price: 599,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Dune Sand", "Warm Beige"],
    stock: 85,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1529374255404-311a2a4f1fd9?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1527719327859-c6ce80353573?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Deep Moss Boxy Heavyweight Crew",
    slug: "deep-moss-boxy-heavyweight-crew",
    category_slug: "unisex",
    description: `Rich dark moss green crafted from carded organic yarn with clean 1-inch neck binding.\n\n• Fabric: 240 GSM Carded Cotton\n• Fit: Boxy Street\n• Care: Cold wash, line dry\n\nCustomer Feedback:\n★ "Rich forest shade." – Mahdi F., Uttara\n★ "Sturdy collar that never sags." – Fariha M., Dhaka`,
    price: 720,
    sale_price: 620,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Deep Moss", "Dark Olive"],
    stock: 65,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1527719327859-c6ce80353573?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Slate Minimalist Typography Tee",
    slug: "slate-minimalist-typography-tee",
    category_slug: "unisex",
    description: `Minimal center-chest micro typography reading 'MEGHRO / STUDIO' in rubberized matte screen print.\n\n• Fabric: 190 GSM Combed Ring-Spun Cotton\n• Fit: Relaxed Fit\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Understated and tasteful branding." – Nayeem B., Dhaka\n★ "Durable rubberized print." – Saima H., Barishal`,
    price: 590,
    sale_price: 499,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Slate Grey", "Off-White"],
    stock: 90,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Raw-Edge Slouchy Cotton Tee",
    slug: "raw-edge-slouchy-cotton-tee",
    category_slug: "unisex",
    description: `Unfinished raw hems at collar and sleeves that gently roll naturally with each wear and wash.\n\n• Fabric: 180 GSM Raw Slub Cotton\n• Fit: Slouchy Casual\n• Care: Wash cold, do not wring\n\nCustomer Feedback:\n★ "Loved the relaxed rolled hems." – Shahriar P., Dhaka\n★ "Super chill aesthetic." – Anika S., Gulshan`,
    price: 620,
    sale_price: null,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Vintage Oatmeal", "Faded Black"],
    stock: 60,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1529374255404-311a2a4f1fd9?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Vintage Crimson Heritage Unisex Tee",
    slug: "vintage-crimson-heritage-unisex-tee",
    category_slug: "unisex",
    description: `Washed crimson red giving an authentic 90s collegiate look with distressed tonal neckband.\n\n• Fabric: 200 GSM Cotton Jersey\n• Fit: Classic Regular\n• Care: Wash cold with dark colors\n\nCustomer Feedback:\n★ "Old-school vintage crimson look." – Hasanul K., Dhaka\n★ "Comfortable and thick." – Rumana Y., Khulna`,
    price: 630,
    sale_price: 540,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Vintage Crimson", "Burgundy Wash"],
    stock: 75,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Faded Graphite Pigment-Dyed Tee",
    slug: "faded-graphite-pigment-dyed-tee",
    category_slug: "unisex",
    description: `Special pigment wash leaves subtle highs and lows around the seams, resembling vintage workwear.\n\n• Fabric: 210 GSM Pigment Dyed Cotton\n• Fit: Relaxed\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "The fading around the seams looks authentic." – Emdad Q., Dhaka\n★ "Soft handfeel from day one." – Nusrat T., Chattogram`,
    price: 660,
    sale_price: 570,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Graphite", "Iron Grey"],
    stock: 80,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Ecru Wabi-Sabi Heavy Jersey",
    slug: "ecru-wabi-sabi-heavy-jersey",
    category_slug: "unisex",
    description: `Unbleached raw ecru cotton featuring natural cotton seed flecks throughout the fabric weave.\n\n• Fabric: 100% Unbleached Virgin Cotton (230 GSM)\n• Fit: Boxy Relaxed\n• Care: Wash cold, dry flat\n\nCustomer Feedback:\n★ "You can see real natural cotton specks!" – Zahid B., Dhaka\n★ "Sublime Japanese minimalist feel." – Tania K., Banani`,
    price: 750,
    sale_price: 650,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Raw Ecru", "Natural Cream"],
    stock: 55,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1527719327859-c6ce80353573?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1529374255404-311a2a4f1fd9?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Forest Shadow Oversized Tee",
    slug: "forest-shadow-oversized-tee",
    category_slug: "unisex",
    description: `Muted dark pine color with low shoulder seam drop and wider sleeve openings.\n\n• Fabric: 210 GSM Combed Cotton\n• Fit: Wide Oversized\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Drapes effortlessly." – Munna H., Dhaka\n★ "Great shade of green." – Sabina J., Rajshahi`,
    price: 640,
    sale_price: 550,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Pine Shadow", "Dark Olive"],
    stock: 70,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1527719327859-c6ce80353573?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Washed Mustard Sun-Drenched Tee",
    slug: "washed-mustard-sun-drenched-tee",
    category_slug: "unisex",
    description: `Golden mustard tone weathered to mimic afternoon sunlight exposure. Warm, welcoming, and relaxed.\n\n• Fabric: 180 GSM Ring-Spun Cotton\n• Fit: Regular Unisex\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Adds a bright pop without being flashy." – Alamin R., Dhaka\n★ "Comfortable daily cotton." – Fahima S., Mymensingh`,
    price: 580,
    sale_price: null,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Mustard Gold", "Ochre"],
    stock: 65,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1529374255404-311a2a4f1fd9?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Urban Concrete Street Crew",
    slug: "urban-concrete-street-crew",
    category_slug: "unisex",
    description: `Cool industrial grey tone with dense interlock construction designed for modern urban wanderers.\n\n• Fabric: 220 GSM Interlock Cotton\n• Fit: Street Boxy\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Smooth interlock weave, no see-through." – Tamim A., Dhaka\n★ "Great streetwear basic." – Shakhawat M., Cumilla`,
    price: 660,
    sale_price: 560,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Concrete Grey", "Ash White"],
    stock: 85,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1527719327859-c6ce80353573?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Washed Plum Casual Boxy Tee",
    slug: "washed-plum-casual-boxy-tee",
    category_slug: "unisex",
    description: `Rich dusty plum shade treated with silicone enzyme wash for supreme liquid-like drape.\n\n• Fabric: 190 GSM Enzyme Washed Cotton\n• Fit: Boxy Regular\n• Care: Gentle wash, hang dry\n\nCustomer Feedback:\n★ "Very unique colorway." – Tasneem D., Dhaka\n★ "Buttery soft fabric." – Kamrul N., Sylhet`,
    price: 670,
    sale_price: 570,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Dusty Plum", "Muted Wine"],
    stock: 60,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Ash Grey Ultra-Relaxed Jersey",
    slug: "ash-grey-ultra-relaxed-jersey",
    category_slug: "unisex",
    description: `Featherweight combed cotton jersey providing unbeatable breathability for sweltering summer afternoons.\n\n• Fabric: 160 GSM Combed Cotton\n• Fit: Ultra Relaxed\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Extremely light and breezy." – Jamil S., Dhaka\n★ "Perfect house and travel tee." – Sharmin F., Bogura`,
    price: 520,
    sale_price: 450,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Ash Grey", "Melange White"],
    stock: 100,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Desert Mirage Neutral Unisex Tee",
    slug: "desert-mirage-neutral-unisex-tee",
    category_slug: "unisex",
    description: `Clean warm khaki stone tone that coordinates seamlessly with black, navy, and earth-toned trousers.\n\n• Fabric: 200 GSM Combed Yarn Cotton\n• Fit: Balanced Relaxed\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Neutral staple that goes with everything." – Rehan K., Dhaka\n★ "High quality finish." – Nabila M., Chattogram`,
    price: 590,
    sale_price: null,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Mirage Stone", "Desert Clay"],
    stock: 75,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1529374255404-311a2a4f1fd9?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1527719327859-c6ce80353573?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Midnight Indigo Heavyweight Tee",
    slug: "midnight-indigo-heavyweight-tee",
    category_slug: "unisex",
    description: `Deep inky midnight indigo hue built with 240 GSM organic cotton yarn. Dense, substantial, and durable.\n\n• Fabric: 240 GSM Heavyweight Cotton\n• Fit: Boxy Architecture\n• Care: Wash cold, do not bleach\n\nCustomer Feedback:\n★ "Substantial weight, feels indestructible." – Rashedul H., Dhaka\n★ "The deep indigo tone is magnificent." – Mehrab Z., Gulshan`,
    price: 740,
    sale_price: 640,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Midnight Indigo", "Dark Cobalt"],
    stock: 65,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1618354691438-25bc04584c23?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=1000&q=80"
    ]
  },

  // ==========================================
  // 4. T-SHIRTS (20 Products)
  // ==========================================
  {
    name: "Deep Teal Classic Tee",
    slug: "deep-teal-classic-tee",
    category_slug: "t-shirts",
    description: `Meghro's signature heritage tee in iconic Deep Teal. 100% combed cotton, 190 GSM, engineered to resist fading.\n\n• Fabric: 190 GSM Combed Bio-Washed Cotton\n• Fit: Signature Tailored Crew\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "The signature Meghro color is stunning in person." – Sifat A., Dhanmondi\n★ "Perfect collar retention wash after wash." – Tanvir H., Dhaka`,
    price: 550,
    sale_price: 450,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Deep Teal", "Icy Mint", "Midnight Black"],
    stock: 140,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1618354691438-25bc04584c23?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Midnight Navy Essential Crewneck",
    slug: "midnight-navy-essential-crewneck",
    category_slug: "t-shirts",
    description: `100% combed cotton jersey with smooth lycra rib neckband that retains its shape wash after wash. The quintessential wardrobe foundation.\n\n• Fabric: 100% Combed Cotton Jersey (185 GSM)\n• Fit: Everyday Regular\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "My go-to daily t-shirt." – Abrar S., Dhaka\n★ "Great color saturation and clean seams." – Noman K., Uttara`,
    price: 520,
    sale_price: 440,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Navy Blue", "Deep Teal", "Charcoal"],
    stock: 120,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1618354691438-25bc04584c23?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Pure White Supima Basic Tee",
    slug: "pure-white-supima-basic-tee",
    category_slug: "t-shirts",
    description: `Silky extra-long staple Supima-grade cotton. Crisp, bright white with zero translucency and silky cooling touch on sensitive skin.\n\n• Fabric: 100% Supima Cotton (195 GSM)\n• Fit: Tailored Clean\n• Care: Wash with whites only\n\nCustomer Feedback:\n★ "Zero transparency, feels silky smooth." – Mehedi Z., Gulshan\n★ "Holds its pristine bright white tone." – Tahmid B., Banani`,
    price: 650,
    sale_price: 550,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Bright White", "Ivory"],
    stock: 140,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Crimson Heather Athletic Tee",
    slug: "crimson-heather-athletic-tee",
    category_slug: "t-shirts",
    description: `Lightweight melange cotton-poly blend offering natural moisture-wicking comfort for active urban lifestyle and daily commutes.\n\n• Fabric: 60% Cotton, 40% Poly Melange (175 GSM)\n• Fit: Athletic Regular\n• Care: Machine wash warm\n\nCustomer Feedback:\n★ "Breathable during hot afternoons." – Sohel R., Dhaka\n★ "Melange texture hides dust very well." – Foysal A., Gazipur`,
    price: 550,
    sale_price: null,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Heather Crimson", "Heather Slate"],
    stock: 75,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Obsidian Black Heavy 240 GSM Tee",
    slug: "obsidian-black-heavy-tee",
    category_slug: "t-shirts",
    description: `Built like a tank. 240 GSM heavyweight combed cotton that drapes cleanly with zero cling and structured shoulders.\n\n• Fabric: 240 GSM Combed Heavy Cotton\n• Fit: Structured Boxy\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Extremely thick and premium." – Mahmudul H., Dhanmondi\n★ "No bunching, clean drape." – Zubair M., Dhaka`,
    price: 720,
    sale_price: 620,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Obsidian Black", "Charcoal"],
    stock: 95,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Coastal Teal Bio-Washed Tee",
    slug: "coastal-teal-bio-washed-tee",
    category_slug: "t-shirts",
    description: `Refreshing coastal turquoise green treated with natural plant-based bio-enzymes to eliminate stray fibers and fuzz.\n\n• Fabric: 180 GSM Bio-Washed Cotton\n• Fit: Regular Fit\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Vibrant summer color." – Rayhan K., Dhaka\n★ "Zero lint after washes." – Ashraful I., Chattogram`,
    price: 540,
    sale_price: 460,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Coastal Teal", "Sea Green"],
    stock: 85,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1618354691438-25bc04584c23?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Heather Grey Premium Combed Tee",
    slug: "heather-grey-premium-combed-tee",
    category_slug: "t-shirts",
    description: `Timeless marled heather grey spun from fine double-carded combed cotton yarn. Soft, comfortable, and versatile.\n\n• Fabric: 85% Cotton, 15% Viscose (185 GSM)\n• Fit: Classic Regular\n• Care: Machine wash warm\n\nCustomer Feedback:\n★ "The gold standard heather grey." – Nabil T., Dhaka\n★ "Super soft on skin." – Rashed A., Sylhet`,
    price: 520,
    sale_price: 450,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Heather Grey", "Charcoal Melange"],
    stock: 110,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Burnt Orange Vintage Crewneck",
    slug: "burnt-orange-vintage-crewneck",
    category_slug: "t-shirts",
    description: `Warm autumnal burnt orange dyed with reactive dyes for rich depth of color that resists fading under harsh sun.\n\n• Fabric: 190 GSM Reactive-Dyed Cotton\n• Fit: Tailored Casual\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Rich terracotta-orange tone." – Shawon D., Dhaka\n★ "Stands out nicely." – Imran K., Khulna`,
    price: 580,
    sale_price: 490,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Burnt Orange", "Clay"],
    stock: 70,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1529374255404-311a2a4f1fd9?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Sage Mist Micro-Ribbed Tee",
    slug: "sage-mist-micro-ribbed-tee",
    category_slug: "t-shirts",
    description: `Ultra-fine 1x1 micro-ribbing gives this tee gentle horizontal elasticity and a modern textured appearance.\n\n• Fabric: 1x1 Micro Ribbed Cotton (190 GSM)\n• Fit: Modern Slim Fit\n• Care: Cold wash, reshape damp\n\nCustomer Feedback:\n★ "Micro texture looks very refined." – Fahim H., Uttara\n★ "Slight stretch makes it very comfortable." – Shakib M., Dhaka`,
    price: 620,
    sale_price: 530,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Sage Mist", "Olive Green"],
    stock: 80,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Royal Indigo Everyday Crew",
    slug: "royal-indigo-everyday-crew",
    category_slug: "t-shirts",
    description: `Dignified royal indigo blue woven from 30s combed yarn with neck tape from shoulder to shoulder.\n\n• Fabric: 185 GSM 30s Combed Cotton\n• Fit: Standard Fit\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Rich indigo tone." – Ariful N., Dhaka\n★ "Very neatly stitched collar." – Jahangir A., Rajshahi`,
    price: 540,
    sale_price: null,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Royal Indigo", "Navy"],
    stock: 90,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1618354691438-25bc04584c23?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Stone Beige Slub Cotton Tee",
    slug: "stone-beige-slub-cotton-tee",
    category_slug: "t-shirts",
    description: `Natural slub knit displaying distinctive horizontal yarn slubs that give tactile depth to this earthy neutral.\n\n• Fabric: 100% Slub Cotton (175 GSM)\n• Fit: Relaxed Casual\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Tactile slub yarn is very stylish." – Masud R., Dhaka\n★ "Breezy and light." – Kamal H., Mymensingh`,
    price: 560,
    sale_price: 480,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Stone Beige", "Oatmeal"],
    stock: 75,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1529374255404-311a2a4f1fd9?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Emerald Forest Combed Jersey",
    slug: "emerald-forest-combed-jersey",
    category_slug: "t-shirts",
    description: `Deep jewel-toned emerald green crafted with compact spun yarn for silky smoothness on sensitive skin.\n\n• Fabric: 195 GSM Compact Combed Cotton\n• Fit: Tailored Regular\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Unique jewel tone green." – Asad K., Dhaka\n★ "Silky handfeel." – Monirul I., Sylhet`,
    price: 590,
    sale_price: 499,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Emerald Forest", "Deep Pine"],
    stock: 80,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1625910513413-562635cc922b?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Dusty Lavender Breathable Tee",
    slug: "dusty-lavender-breathable-tee",
    category_slug: "t-shirts",
    description: `Gentle muted pastel lavender tone created for subtle distinction and calm aesthetic sensibilities.\n\n• Fabric: 175 GSM Ring-Spun Cotton\n• Fit: Regular Fit\n• Care: Machine wash delicate\n\nCustomer Feedback:\n★ "Calm pastel shade." – Tanzeel S., Dhaka\n★ "Lightweight and breathable." – Arifur R., Barishal`,
    price: 530,
    sale_price: null,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Dusty Lavender", "Lilac"],
    stock: 65,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1554568218-0f1715e72254?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Charcoal Heather Dry-Touch Tee",
    slug: "charcoal-heather-dry-touch-tee",
    category_slug: "t-shirts",
    description: `Textured melange cotton with a crisp dry handfeel that does not adhere to skin during humid monsoon days.\n\n• Fabric: 180 GSM Dry-Touch Cotton Melange\n• Fit: Regular Casual\n• Care: Machine wash warm\n\nCustomer Feedback:\n★ "Dry touch fabric is ideal for Dhaka rains." – Sayeed H., Dhaka\n★ "Comfortable all day." – Nasir Q., Rangpur`,
    price: 540,
    sale_price: 460,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Charcoal Melange", "Gunmetal"],
    stock: 85,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Golden Sand Heavyweight Tee",
    slug: "golden-sand-heavyweight-tee",
    category_slug: "t-shirts",
    description: `Subtle golden sand undertone in dense 230 GSM carded organic cotton. Solid drape with zero transparency.\n\n• Fabric: 230 GSM Carded Organic Cotton\n• Fit: Modern Boxy\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Substantial weight and nice warm tone." – Mahmud P., Dhaka\n★ "High-end streetwear feel." – Roni K., Bogura`,
    price: 680,
    sale_price: 580,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Golden Sand", "Desert Clay"],
    stock: 70,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1529374255404-311a2a4f1fd9?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1527719327859-c6ce80353573?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Seafoam Green Lightweight Summer Tee",
    slug: "seafoam-green-lightweight-summer-tee",
    category_slug: "t-shirts",
    description: `Cool pastel seafoam green crafted from lightweight 160 GSM combed cotton. Exceptionally airy and gentle on skin.\n\n• Fabric: 160 GSM Combed Cotton\n• Fit: Casual Regular\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Very airy in 35-degree heat." – Ziaur R., Dhaka\n★ "Color is refreshing." – Enamul H., Sylhet`,
    price: 490,
    sale_price: 420,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Seafoam Green", "Mint"],
    stock: 90,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1554568218-0f1715e72254?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Coral Blush Mercerized Tee",
    slug: "coral-blush-mercerized-tee",
    category_slug: "t-shirts",
    description: `Warm coral tone with a subtle silk finish from light yarn mercerization. Sophisticated casual luxury.\n\n• Fabric: 185 GSM Mercerized Cotton\n• Fit: Tailored Clean\n• Care: Gentle wash, flat dry\n\nCustomer Feedback:\n★ "Unique coral hue." – Alif M., Dhaka\n★ "Lustrous finish without feeling artificial." – Mahbub T., Chittagong`,
    price: 660,
    sale_price: 560,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Coral Blush", "Peach"],
    stock: 65,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1529374255404-311a2a4f1fd9?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Arctic Blue Cool-Tech Jersey",
    slug: "arctic-blue-cool-tech-jersey",
    category_slug: "t-shirts",
    description: `Cool-tech micro modal infused cotton that actively lowers skin surface temperature through rapid vapor dissipation.\n\n• Fabric: 70% Cotton, 30% Cooling Micro-Modal (170 GSM)\n• Fit: Modern Active Fit\n• Care: Cold wash, line dry\n\nCustomer Feedback:\n★ "Noticeably cooler when walking outdoors." – Faruk K., Dhaka\n★ "Great technology and comfortable cut." – Tariq B., Uttara`,
    price: 640,
    sale_price: 540,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Arctic Blue", "Ice Cyan"],
    stock: 80,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1618354691438-25bc04584c23?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Rustic Maroon Bio-Soft Tee",
    slug: "rustic-maroon-bio-soft-tee",
    category_slug: "t-shirts",
    description: `Deep rustic maroon that pairs effortlessly with raw denim and neutral chino trousers.\n\n• Fabric: 190 GSM Bio-Washed Ring-Spun Cotton\n• Fit: Tailored Regular\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Rich wine maroon shade." – Imtiaz A., Dhaka\n★ "Zero shrinkage after multiple washes." – Jewel H., Khulna`,
    price: 570,
    sale_price: 490,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Rustic Maroon", "Dark Burgundy"],
    stock: 85,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Pitch Black Lycra-Blend Slim Tee",
    slug: "pitch-black-lycra-blend-slim-tee",
    category_slug: "t-shirts",
    description: `Form-accentuating 95/5 cotton-spandex jersey that fits cleanly across chest and arms without feeling restrictive.\n\n• Fabric: 95% Combed Cotton, 5% Lycra (200 GSM)\n• Fit: Slim Muscle Fit\n• Care: Wash cold, do not dry clean\n\nCustomer Feedback:\n★ "Great stretch for athletic builds." – Shamim R., Dhaka\n★ "Keeps its jet black depth." – Hasan T., Banani`,
    price: 590,
    sale_price: 510,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Pitch Black", "Deep Charcoal"],
    stock: 95,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1583743814966-8936f5b7be1a?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80"
    ]
  },

  // ==========================================
  // 5. POLO (20 Products)
  // ==========================================
  {
    name: "Navy Signature Polo",
    slug: "navy-signature-polo",
    category_slug: "polo",
    description: `Classic 2-button pique polo with high-density anti-curl collar and ribbed sleeve bands. Timeless smart casual wear.\n\n• Fabric: 220 GSM Combed Cotton Pique\n• Fit: Tailored Modern Fit\n• Care: Machine wash cold, dry flat\n\nCustomer Feedback:\n★ "Collar remains perfectly flat after washing." – Abrar K., Banani\n★ "Premium button details." – Tanvir A., Dhaka`,
    price: 950,
    sale_price: 790,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Classic Navy", "White", "Jet Black"],
    stock: 100,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1625910513413-562635cc922b?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Sand Beige Textured Knit Polo",
    slug: "sand-beige-textured-knit-polo",
    category_slug: "polo",
    description: `Open-weave knit polo with retro Johnny collar and tailored cuffs. Sophisticated resort-casual aesthetic made for smart Friday gatherings.\n\n• Fabric: 100% Cotton Knit Open Weave\n• Fit: Relaxed Elegance\n• Care: Gentle cold cycle, dry flat\n\nCustomer Feedback:\n★ "Looks like a luxury Italian knit." – Farhan M., Gulshan\n★ "Very breathable knit texture." – Zubair K., Dhaka`,
    price: 1050,
    sale_price: 890,
    sizes: ["M", "L", "XL", "XXL"],
    colors: ["Sand Beige", "Pearl White"],
    stock: 45,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1625910513413-562635cc922b?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Monochrome Striped Pique Polo",
    slug: "monochrome-striped-pique-polo",
    category_slug: "polo",
    description: `Fine micro-stripe pattern woven in 220 GSM combed cotton pique. Reinforced side vents with herringbone tape for uninhibited movement.\n\n• Fabric: 220 GSM Yarn-Dyed Cotton Pique\n• Fit: Regular Fit\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Smart and sharp for executive meetings." – Nafis I., Dhaka\n★ "Side vents give great comfort when seated." – Sayeed H., Dhanmondi`,
    price: 980,
    sale_price: 850,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Black/White", "Navy/White"],
    stock: 55,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1625910513413-562635cc922b?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Burgundy Royal Club Polo",
    slug: "burgundy-royal-club-polo",
    category_slug: "polo",
    description: `Deep wine hue in mercerized cotton for a subtle sheen and luxurious drape at formal-casual gatherings and evening dinners.\n\n• Fabric: 210 GSM Mercerized Combed Cotton\n• Fit: Tailored Clean\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Deep royal wine color." – Shakil A., Dhaka\n★ "Lustrous and dressy." – Mahir B., Chattogram`,
    price: 950,
    sale_price: 790,
    sizes: ["M", "L", "XL", "XXL"],
    colors: ["Burgundy", "Dark Forest"],
    stock: 50,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Forest Pique Luxury Polo",
    slug: "forest-pique-luxury-polo",
    category_slug: "polo",
    description: `Rich dark forest green with horn buttons and contrast collar piping on the inside neckband.\n\n• Fabric: 230 GSM Pique Cotton\n• Fit: Standard Tailored\n• Care: Wash cold, hang dry\n\nCustomer Feedback:\n★ "Rich forest green." – Shovon R., Dhaka\n★ "Thick quality pique." – Kamrul N., Sylhet`,
    price: 920,
    sale_price: 799,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Forest Green", "Olive"],
    stock: 65,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1625910513413-562635cc922b?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Glacier Mint Tipped-Collar Polo",
    slug: "glacier-mint-tipped-collar-polo",
    category_slug: "polo",
    description: `Soft pastel mint base with twin contrast white racing stripes along the collar edge and sleeve cuffs.\n\n• Fabric: 210 GSM Combed Cotton\n• Fit: Sport Smart\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Contrast tipping looks very sporty and clean." – Nayeem F., Dhaka\n★ "Refreshing colorway." – Tareq M., Rajshahi`,
    price: 890,
    sale_price: 760,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Glacier Mint", "Teal"],
    stock: 70,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1625910513413-562635cc922b?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Jet Black Minimalist Zip Polo",
    slug: "jet-black-minimalist-zip-polo",
    category_slug: "polo",
    description: `Modern hidden quarter-zip placket with gunmetal zip puller replacing traditional button plackets.\n\n• Fabric: 220 GSM Interlock Pique\n• Fit: Clean Slim Fit\n• Care: Wash cold inside out\n\nCustomer Feedback:\n★ "Quarter zip gives an ultra-clean sleek look." – Arifur S., Dhaka\n★ "Very modern." – Enamul K., Gulshan`,
    price: 1100,
    sale_price: 950,
    sizes: ["M", "L", "XL", "XXL"],
    colors: ["Jet Black", "Charcoal"],
    stock: 50,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1625910513413-562635cc922b?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Vintage White Honeycomb Polo",
    slug: "vintage-white-honeycomb-polo",
    category_slug: "polo",
    description: `Warm off-white honeycomb knit providing generous airflow across skin during outdoor social events.\n\n• Fabric: 100% Breathable Honeycomb Cotton\n• Fit: Relaxed Regular\n• Care: Wash with whites, dry in shade\n\nCustomer Feedback:\n★ "Natural off-white that looks classy." – Jamil H., Dhaka\n★ "Honeycomb weave is super breathable." – Shaon B., Bogura`,
    price: 940,
    sale_price: 820,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Warm White", "Ivory"],
    stock: 80,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Slate Blue Mercerized Silk-Touch Polo",
    slug: "slate-blue-mercerized-silk-touch-polo",
    category_slug: "polo",
    description: `Spun from long staple Egyptian cotton with a gentle silk sheen that enhances its sophisticated slate blue hue.\n\n• Fabric: 200 GSM Mercerized Giza Cotton\n• Fit: Tailored Slim Fit\n• Care: Gentle wash, low iron\n\nCustomer Feedback:\n★ "Unbelievable smoothness." – Farhan S., Dhaka\n★ "Wore it to an evening gala, looked great." – Monirul A., Sylhet`,
    price: 1190,
    sale_price: 990,
    sizes: ["M", "L", "XL", "XXL"],
    colors: ["Slate Blue", "Midnight Navy"],
    stock: 40,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1625910513413-562635cc922b?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Olive Heather Classic 2-Button Polo",
    slug: "olive-heather-classic-2-button-polo",
    category_slug: "polo",
    description: `Subtle two-tone heather olive weave with engraved genuine coconut husk buttons.\n\n• Fabric: 215 GSM Combed Cotton Pique\n• Fit: Everyday Regular\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Real coconut buttons add authentic charm." – Sajjad H., Dhaka\n★ "Fits true to size." – Tanmoy R., Mymensingh`,
    price: 880,
    sale_price: 750,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Olive Heather", "Forest"],
    stock: 75,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1625910513413-562635cc922b?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Terracotta Textured Knit Polo",
    slug: "terracotta-textured-knit-polo",
    category_slug: "polo",
    description: `Retro resort polo knit featuring a ribbed hemline that rests cleanly over trouser waistbands.\n\n• Fabric: 100% Textured Cotton Knit\n• Fit: Resort Casual\n• Care: Flat dry recommended\n\nCustomer Feedback:\n★ "Warm terracotta shade." – Mahbubur Z., Dhaka\n★ "Ribbed waistband keeps it sitting neat." – Asif U., Chattogram`,
    price: 1080,
    sale_price: 920,
    sizes: ["M", "L", "XL", "XXL"],
    colors: ["Terracotta", "Clay"],
    stock: 45,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Oxford Grey Smart Casual Polo",
    slug: "oxford-grey-smart-casual-polo",
    category_slug: "polo",
    description: `Light grey melange pique polo with reinforced collar construction designed specifically to prevent curling.\n\n• Fabric: 220 GSM Cotton Pique\n• Fit: Standard Fit\n• Care: Machine wash warm\n\nCustomer Feedback:\n★ "No collar curl whatsoever." – Rayhan P., Dhaka\n★ "Professional enough for Friday office wear." – Alvi S., Khulna`,
    price: 890,
    sale_price: 780,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Oxford Grey", "Charcoal"],
    stock: 90,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1625910513413-562635cc922b?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Mocha Brown Johnny Collar Polo",
    slug: "mocha-brown-johnny-collar-polo",
    category_slug: "polo",
    description: `Buttonless Johnny collar polo tailored in deep coffee mocha knit with ribbed sleeve cuffs.\n\n• Fabric: 100% Breathable Knit Cotton\n• Fit: Tailored Clean\n• Care: Dry flat, iron on low\n\nCustomer Feedback:\n★ "Johnny collar looks very sleek." – Tahmid Q., Dhaka\n★ "Understated elegance." – Nabil K., Barishal`,
    price: 1120,
    sale_price: 960,
    sizes: ["M", "L", "XL", "XXL"],
    colors: ["Mocha Brown", "Espresso"],
    stock: 50,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1625910513413-562635cc922b?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Royal Navy Nautical Stripe Polo",
    slug: "royal-navy-nautical-stripe-polo",
    category_slug: "polo",
    description: `Horizontal yachting stripes in crisp navy and ecru white with navy contrast collar and placket.\n\n• Fabric: 210 GSM Yarn-Dyed Pique\n• Fit: Regular Fit\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Classic maritime style." – Kamrul A., Dhaka\n★ "Very comfortable cotton." – Sohel B., Chittagong`,
    price: 940,
    sale_price: 810,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Navy/White", "Teal/White"],
    stock: 65,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Sage Green Breathable Pique Polo",
    slug: "sage-green-breathable-pique-polo",
    category_slug: "polo",
    description: `Light herbaceous sage green crafted in open pique weave with subtle side vent detailing.\n\n• Fabric: 200 GSM Combed Cotton Pique\n• Fit: Modern Casual\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Calm sage green color." – Arifur T., Dhaka\n★ "Perfect for weekend outings." – Nasirul M., Rangpur`,
    price: 890,
    sale_price: null,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Sage Green", "Olive"],
    stock: 70,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1625910513413-562635cc922b?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Crimson Heritage Golf Polo",
    slug: "crimson-heritage-golf-polo",
    category_slug: "polo",
    description: `Sport-ready breathable stretch cotton pique allowing complete 360-degree shoulder swing freedom.\n\n• Fabric: 95% Cotton, 5% Spandex Pique\n• Fit: Athletic Freedom Fit\n• Care: Wash cold, tumble dry low\n\nCustomer Feedback:\n★ "Great stretch during movement." – Shakil R., Dhaka\n★ "Looks sharp on the course." – Imtiaz F., Comilla`,
    price: 990,
    sale_price: 850,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Heritage Crimson", "Black"],
    stock: 60,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1625910513413-562635cc922b?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Oatmeal Melange Ribbed Polo",
    slug: "oatmeal-melange-ribbed-polo",
    category_slug: "polo",
    description: `Warm oatmeal tone featuring textured rib collar and hem in a clean buttonless V-neck placket.\n\n• Fabric: 100% Melange Cotton Knit\n• Fit: Relaxed Casual\n• Care: Wash cold, dry flat\n\nCustomer Feedback:\n★ "Warm grounding texture." – Rashed K., Dhaka\n★ "Pairs well with navy chinos." – Zahidul I., Bogura`,
    price: 1050,
    sale_price: 890,
    sizes: ["M", "L", "XL", "XXL"],
    colors: ["Oatmeal Melange", "Cream"],
    stock: 50,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Steel Blue Micro-Waffle Polo",
    slug: "steel-blue-micro-waffle-polo",
    category_slug: "polo",
    description: `Micro waffle grid pattern offers tactile distinction while preserving the structured lines of a formal polo.\n\n• Fabric: 215 GSM Micro-Waffle Cotton\n• Fit: Tailored Clean\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Micro waffle texture is subtle and classy." – Mehedi A., Dhaka\n★ "Comfortable collar." – Tanveer S., Rajshahi`,
    price: 960,
    sale_price: 820,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Steel Blue", "Navy"],
    stock: 65,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1625910513413-562635cc922b?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Anthracite Grey Tech-Knit Polo",
    slug: "anthracite-grey-tech-knit-polo",
    category_slug: "polo",
    description: `Engineered performance knit polo with bonded collar edges and seamless laser-cut buttonholes.\n\n• Fabric: 90% Combed Cotton, 10% Lycra Tech\n• Fit: Modern Slim\n• Care: Machine wash delicate\n\nCustomer Feedback:\n★ "Bonded collar is crisp as can be." – Mahmudur H., Dhaka\n★ "Great modern technical polo." – Sajid P., Sylhet`,
    price: 1150,
    sale_price: 980,
    sizes: ["M", "L", "XL", "XXL"],
    colors: ["Anthracite Grey", "Matte Black"],
    stock: 45,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1625910513413-562635cc922b?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1598033129183-c4f50c736f10?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Ivory Cream Resort-Collar Polo",
    slug: "ivory-cream-resort-collar-polo",
    category_slug: "polo",
    description: `Cuban camp-inspired open resort collar in rich ivory cream. Breathable loose gauge knit.\n\n• Fabric: 100% Fine Long Staple Cotton\n• Fit: Resort Relaxed\n• Care: Gentle wash, flat dry\n\nCustomer Feedback:\n★ "Instant holiday resort vibe." – Zubair N., Dhaka\n★ "Airy, soft, and feels luxurious." – Nabil F., Gulshan`,
    price: 1090,
    sale_price: 940,
    sizes: ["M", "L", "XL", "XXL"],
    colors: ["Ivory Cream", "Sand"],
    stock: 55,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1625910513413-562635cc922b?auto=format&fit=crop&w=1000&q=80"
    ]
  },

  // ==========================================
  // 6. HENLEY (20 Products)
  // ==========================================
  {
    name: "Mint Henley Tee",
    slug: "mint-henley-tee",
    category_slug: "henley",
    description: `Light refreshing mint green henley crafted with natural coconut buttons and reinforced placket.\n\n• Fabric: 100% Combed Cotton (195 GSM)\n• Fit: Casual Tailored\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Refreshing mint tone." – Abrar K., Dhaka\n★ "Buttons and stitching are top notch." – Sifat R., Dhanmondi`,
    price: 750,
    sale_price: null,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Pastel Mint", "White"],
    stock: 80,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Waffle Knit Charcoal Long Sleeve Henley",
    slug: "waffle-knit-charcoal-long-sleeve-henley",
    category_slug: "henley",
    description: `Thermal waffle knit in 260 GSM breathable cotton. Ideal for breezy evenings and air-conditioned workspaces with ribbed cuffs.\n\n• Fabric: 260 GSM Thermal Waffle Cotton\n• Fit: Standard Relaxed\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Heavy waffle knit, super comfortable." – Farhan M., Dhaka\n★ "Ribbed cuffs keep sleeves in place." – Tanvir S., Uttara`,
    price: 950,
    sale_price: 820,
    sizes: ["M", "L", "XL", "XXL"],
    colors: ["Charcoal", "Oatmeal", "Olive"],
    stock: 65,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Heather Oatmeal 3-Button Henley",
    slug: "heather-oatmeal-3-button-henley",
    category_slug: "henley",
    description: `Vintage-inspired melange jersey with real wood buttons and contrast neck tape. Timeless understated aesthetic tailored for everyday comfort.\n\n• Fabric: 200 GSM Combed Cotton Melange\n• Fit: Classic Regular\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Warm oatmeal color, looks great with denim." – Zubair K., Dhaka\n★ "Natural wooden buttons are a nice touch." – Shovon H., Sylhet`,
    price: 780,
    sale_price: 680,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Oatmeal", "Heather Grey"],
    stock: 70,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Indigo Washed Slub Henley",
    slug: "indigo-washed-slub-henley",
    category_slug: "henley",
    description: `Unique slub yarn texture with deep indigo dye that subtly fades and patinas with every wear. Natural coconut husk buttons complete the piece.\n\n• Fabric: 190 GSM Indigo-Dyed Slub Cotton\n• Fit: Relaxed Casual\n• Care: Wash with dark colors\n\nCustomer Feedback:\n★ "Indigo patina gets better after every wash." – Asif U., Dhaka\n★ "Unique slub texture." – Nabil B., Chattogram`,
    price: 850,
    sale_price: null,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Indigo", "Vintage Black"],
    stock: 50,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Rust Brown Heavy Cotton Henley",
    slug: "rust-brown-heavy-cotton-henley",
    category_slug: "henley",
    description: `Substantial 220 GSM combed cotton in rich earth rust tone. 3-button placket reinforced with herringbone tape.\n\n• Fabric: 220 GSM Heavy Combed Cotton\n• Fit: Tailored Regular\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Rich autumn rust tone." – Shakil R., Dhaka\n★ "Very sturdy construction." – Mahbubur M., Khulna`,
    price: 820,
    sale_price: 720,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Rust Brown", "Terracotta"],
    stock: 60,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Olive Drab 4-Button Thermal Henley",
    slug: "olive-drab-4-button-thermal-henley",
    category_slug: "henley",
    description: `Military-spec 4-button deep placket henley with double-layer neckband and heavy rib knit cuffs.\n\n• Fabric: 250 GSM Heavy Thermal Cotton\n• Fit: Rugged Athletic\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "4-button deep placket looks badass." – Emran K., Dhaka\n★ "Very warm and heavy duty." – Tareq N., Sylhet`,
    price: 890,
    sale_price: 780,
    sizes: ["M", "L", "XL", "XXL"],
    colors: ["Olive Drab", "Army Green"],
    stock: 55,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Off-White Vintage Slub Henley",
    slug: "off-white-vintage-slub-henley",
    category_slug: "henley",
    description: `Unbleached cream slub yarn with antique pewter metal buttons and raw coverstitched hem.\n\n• Fabric: 185 GSM Pure Slub Cotton\n• Fit: Relaxed Casual\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Pewter buttons look amazing." – Nayeem B., Dhaka\n★ "Natural cream tone." – Zahidul H., Barishal`,
    price: 760,
    sale_price: 660,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Off-White", "Cream"],
    stock: 75,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Deep Navy Ribbed Cuff Henley",
    slug: "deep-navy-ribbed-cuff-henley",
    category_slug: "henley",
    description: `Long sleeve henley in dense midnight navy with snug 2x2 ribbed wrist cuffs that push up easily.\n\n• Fabric: 210 GSM Combed Cotton\n• Fit: Standard Fit\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Cuffs don't stretch out over the day." – Arif A., Dhaka\n★ "Deep navy stays dark." – Kamrul J., Bogura`,
    price: 880,
    sale_price: 760,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Deep Navy", "Midnight Black"],
    stock: 80,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Slate Grey Raglan Sleeve Henley",
    slug: "slate-grey-raglan-sleeve-henley",
    category_slug: "henley",
    description: `Seamless raglan shoulder construction eliminates shoulder friction, tailored from heather slate combed cotton.\n\n• Fabric: 195 GSM Raglan Cotton Knit\n• Fit: Athletic Fit\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Great shoulder mobility." – Sayeed M., Dhaka\n★ "Super comfortable." – Tanvir B., Rajshahi`,
    price: 790,
    sale_price: 690,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Slate Grey", "Charcoal"],
    stock: 70,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Terracotta Waffle-Knit Henley",
    slug: "terracotta-waffle-knit-henley",
    category_slug: "henley",
    description: `Warm baked clay tone in medium-weight waffle stitch with contrasting matte brown buttons.\n\n• Fabric: 230 GSM Waffle Knit Cotton\n• Fit: Casual Regular\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Terracotta hue is so warm and handsome." – Mehedi N., Dhaka\n★ "Very breathable waffle texture." – Shamim P., Chittagong`,
    price: 840,
    sale_price: 720,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Terracotta", "Clay"],
    stock: 60,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Washed Black Distressed Henley",
    slug: "washed-black-distressed-henley",
    category_slug: "henley",
    description: `Sun-faded washed black with subtle artisanal distressing along the collar and button placket edges.\n\n• Fabric: 210 GSM Enzyme Washed Cotton\n• Fit: Vintage Boxy\n• Care: Machine wash inside out\n\nCustomer Feedback:\n★ "Vintage rock and roll aesthetic." – Alamin Q., Dhaka\n★ "Faded charcoal looks very stylish." – Rifat H., Dhanmondi`,
    price: 820,
    sale_price: 699,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Washed Black", "Faded Charcoal"],
    stock: 65,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Forest Moss Heavyweight Long Henley",
    slug: "forest-moss-heavyweight-long-henley",
    category_slug: "henley",
    description: `Long sleeve henley tailored in heavy 250 GSM deep forest moss cotton with reinforced elbow patches.\n\n• Fabric: 250 GSM Heavy Cotton with Canvas Elbow Patches\n• Fit: Rugged Regular\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Elbow patches add great rugged character." – Ashiqur M., Dhaka\n★ "Sturdy and warm." – Sohel K., Sylhet`,
    price: 980,
    sale_price: 850,
    sizes: ["M", "L", "XL", "XXL"],
    colors: ["Forest Moss", "Dark Olive"],
    stock: 45,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Sand Dune Coconut Button Henley",
    slug: "sand-dune-coconut-button-henley",
    category_slug: "henley",
    description: `Desert dune beige with natural laser-engraved coconut buttons and clean flatlock stitch construction.\n\n• Fabric: 190 GSM Combed Cotton\n• Fit: Everyday Relaxed\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Calm neutral tone." – Zubair S., Dhaka\n★ "Buttons are real polished coconut husk." – Jamil T., Mymensingh`,
    price: 760,
    sale_price: 650,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Sand Dune", "Off-White"],
    stock: 70,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Heather Denim Casual Henley",
    slug: "heather-denim-casual-henley",
    category_slug: "henley",
    description: `Light heather blue slub jersey designed to mirror the easy charm of a vintage chambray shirt.\n\n• Fabric: 185 GSM Slub Yarn Cotton\n• Fit: Modern Regular\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Soft slub feel." – Hasanul B., Dhaka\n★ "Looks great with chinos." – Farhan A., Rangpur`,
    price: 770,
    sale_price: 670,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Heather Denim", "Slate Blue"],
    stock: 65,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Crimson Heather Slub Henley",
    slug: "crimson-heather-slub-henley",
    category_slug: "henley",
    description: `Warm marled crimson with subtle slub grain, antique brass snaps, and curved baseball shirt hem.\n\n• Fabric: 195 GSM Slub Cotton\n• Fit: Curved Hem Tailored\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Curved hem sits very naturally." – Tanveer J., Dhaka\n★ "Deep rich crimson heather." – Munir K., Bogura`,
    price: 810,
    sale_price: 699,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Crimson Heather", "Maroon"],
    stock: 60,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Natural Cream Unbleached Raw Henley",
    slug: "natural-cream-unbleached-raw-henley",
    category_slug: "henley",
    description: `Completely unbleached virgin cotton displaying natural texture and raw organic character throughout.\n\n• Fabric: 100% Unbleached Cotton (210 GSM)\n• Fit: Relaxed Casual\n• Care: Hand or gentle machine wash\n\nCustomer Feedback:\n★ "Feels pure and organic." – Sifatul H., Dhaka\n★ "Very comfortable in warm weather." – Anisur R., Khulna`,
    price: 790,
    sale_price: null,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Natural Cream", "Ecru"],
    stock: 70,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Vintage Khaki 3-Button Jersey",
    slug: "vintage-khaki-3-button-jersey",
    category_slug: "henley",
    description: `Tactical utility khaki tone crafted in smooth jersey knit with tonal reinforced placket box stitching.\n\n• Fabric: 200 GSM Ring-Spun Cotton\n• Fit: Standard Fit\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Versatile khaki tone." – Mehedi I., Dhaka\n★ "Clean durable box stitch on placket." – Shakib Z., Barishal`,
    price: 770,
    sale_price: 660,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Vintage Khaki", "Sand"],
    stock: 75,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Charcoal Melange Stretch Henley",
    slug: "charcoal-melange-stretch-henley",
    category_slug: "henley",
    description: `Infused with 5% elastane for unrestricted shoulder reach and shape retention through repetitive laundering.\n\n• Fabric: 95% Cotton, 5% Elastane (205 GSM)\n• Fit: Stretch Athletic\n• Care: Machine wash cold\n\nCustomer Feedback:\n★ "Great stretch without bagging out." – Rayhan S., Dhaka\n★ "Very flattering athletic cut." – Zahid M., Chittagong`,
    price: 840,
    sale_price: 720,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Charcoal Melange", "Black"],
    stock: 80,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Dusty Teal Mineral Wash Henley",
    slug: "dusty-teal-mineral-wash-henley",
    category_slug: "henley",
    description: `Treated with natural mineral wash that deposits soft tonal highlights across the deep teal dye.\n\n• Fabric: 210 GSM Mineral Wash Cotton\n• Fit: Tailored Relaxed\n• Care: Wash cold inside out\n\nCustomer Feedback:\n★ "Subtle mineral fade looks custom made." – Farhan B., Dhaka\n★ "Durable fabric that stays soft." – Touhid R., Rajshahi`,
    price: 830,
    sale_price: 710,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Dusty Teal", "Deep Pine"],
    stock: 65,
    featured: false,
    images: [
      "https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=1000&q=80"
    ]
  },
  {
    name: "Midnight Navy Heavy Waffle Henley",
    slug: "midnight-navy-heavy-waffle-henley",
    category_slug: "henley",
    description: `Deep inky blue thermal waffle with reinforced neck and placket. Keeps you comfortable in cool breeze or air conditioning.\n\n• Fabric: 260 GSM Heavyweight Waffle Cotton\n• Fit: Comfort Fit\n• Care: Machine wash warm, dry flat\n\nCustomer Feedback:\n★ "Thick thermal weave, super cozy." – Arifur Q., Dhaka\n★ "Buttons and neckline look stellar." – Shahriar N., Sylhet`,
    price: 960,
    sale_price: 830,
    sizes: ["M", "L", "XL", "XXL"],
    colors: ["Midnight Navy", "Black"],
    stock: 55,
    featured: true,
    images: [
      "https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&w=1000&q=80",
      "https://images.unsplash.com/photo-1512436991641-6745cdb1723f?auto=format&fit=crop&w=1000&q=80"
    ]
  }
];

async function run() {
  console.log("Fetching categories from Supabase...");
  const { data: categories, error: catError } = await supabase.from("categories").select("id, slug, name");
  if (catError || !categories) {
    console.error("Error fetching categories:", catError);
    process.exit(1);
  }

  const catMap = new Map(categories.map(c => [c.slug, c.id]));
  console.log("Categories found:", Array.from(catMap.entries()));

  console.log(`Processing ${ALL_PRODUCTS.length} products...`);

  let inserted = 0;
  let updated = 0;

  for (const item of ALL_PRODUCTS) {
    const category_id = catMap.get(item.category_slug);
    if (!category_id) {
      console.warn(`Category slug '${item.category_slug}' not found! Skipping '${item.name}'`);
      continue;
    }

    const payload = {
      name: item.name,
      slug: item.slug,
      category_id,
      description: item.description,
      price: item.price,
      sale_price: item.sale_price,
      sizes: item.sizes,
      colors: item.colors,
      stock: item.stock,
      low_stock_threshold: 10,
      featured: item.featured,
      active: true,
      images: item.images,
    };

    const { data: existing } = await supabase
      .from("products")
      .select("id")
      .eq("slug", item.slug)
      .maybeSingle();

    if (existing) {
      const { error: updErr } = await supabase
        .from("products")
        .update(payload)
        .eq("id", existing.id);
      if (updErr) {
        console.error(`Error updating ${item.slug}:`, updErr);
      } else {
        updated++;
      }
    } else {
      const { error: insErr } = await supabase
        .from("products")
        .insert(payload);
      if (insErr) {
        console.error(`Error inserting ${item.slug}:`, insErr);
      } else {
        inserted++;
      }
    }
  }

  console.log(`Finished processing: ${inserted} inserted, ${updated} updated.`);

  // Verify final counts
  const { data: allProds } = await supabase.from("products").select("id, category_id, active");
  console.log(`Total products in database: ${allProds?.length}`);
  for (const c of categories) {
    const count = allProds?.filter(p => p.category_id === c.id).length;
    console.log(`- ${c.name} (${c.slug}): ${count} products`);
  }
}

run();
