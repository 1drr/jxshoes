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

async function run() {
  const { data: cats, error: errC } = await supabase.from("categories").select("*");
  console.log("Categories:", cats, errC);

  const { data: prods, error: errP } = await supabase.from("products").select("id, name, slug, category_id, active, featured, price, sale_price");
  console.log("Products count:", prods?.length, errP);
  console.log("Products:", prods);
}

run();
