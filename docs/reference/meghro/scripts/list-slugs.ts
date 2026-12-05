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

const { data, error } = await supabase
  .from("products")
  .select("slug, category_id")
  .order("category_id");

if (error) { console.error(error); process.exit(1); }

for (const p of data!) {
  console.log(p.slug);
}
console.log(`\nTotal: ${data!.length}`);
