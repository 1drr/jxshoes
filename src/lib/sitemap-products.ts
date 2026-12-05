import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

// Complete public catalog only; any failed batch aborts the response.
export async function sitemapProductSlugs(client: SupabaseClient<Database>): Promise<string[]> {
  const slugs: string[] = [];
  const pageSize = 1000;
  for (let offset = 0; ; ) {
    const { data, error } = await client.from("products").select("slug")
      .eq("active", true).order("id").range(offset, offset + pageSize - 1);
    if (error) throw error;
    if (!data) throw new Error("Catalog query returned no data");
    if (data.length === 0) break;
    slugs.push(...data.map((row) => row.slug));
    offset += data.length;
  }
  return slugs;
}