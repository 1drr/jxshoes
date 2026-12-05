import { getRepositories } from "@/server/repositories";

// Complete public catalog only; any failed batch aborts the response.
export async function sitemapProductSlugs(): Promise<string[]> {
  return (await getRepositories()).catalog.listActiveProductSlugs();
}
