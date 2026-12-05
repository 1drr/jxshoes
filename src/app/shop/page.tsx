"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { StoreLayout } from "@/components/store/StoreLayout";
import { ProductCard } from "@/components/store/ProductCard";
import { categoriesQuery, finalPrice, productsQuery } from "@/lib/store";
import { productCategoriesQuery, productsForCategory } from "@/lib/catalog";

const SIZES = ["S", "M", "L", "XL", "XXL"];

function ShopContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const category = searchParams.get("category") || undefined;
  const size = searchParams.get("size") || undefined;
  const sort = (searchParams.get("sort") as "new" | "low" | "high") || "new";
  const max = searchParams.get("max") ? Number(searchParams.get("max")) : undefined;

  const { data: cats = [], isLoading: catsLoading } = useQuery(categoriesQuery);
  const { data: products = [], isLoading } = useQuery(productsQuery);
  const { data: pairs = [] } = useQuery(productCategoriesQuery);
  const cat = cats.find((c) => c.slug === category);

  // An explicit ?category= that matches no category must NOT fall back to "all
  // products" — that made unknown/renamed slugs leak the entire catalog into
  // every category page. Show a dedicated not-found state instead.
  const unknownCategory = !catsLoading && !!category && !cat;

  let list = productsForCategory(products, cat?.id ?? null, pairs).filter(
    (p) => (!size || p.sizes.includes(size)) && (!max || finalPrice(p) <= max)
  );
  if (unknownCategory) list = [];

  if (sort === "low") list = [...list].sort((a, b) => finalPrice(a) - finalPrice(b));
  if (sort === "high") list = [...list].sort((a, b) => finalPrice(b) - finalPrice(a));

  const updateFilters = (patch: Record<string, string | undefined>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(patch).forEach(([key, value]) => {
      if (value === undefined) {
        params.delete(key);
      } else {
        params.set(key, value);
      }
    });
    router.push(`/shop?${params.toString()}`);
  };

  const chip = (active: boolean) =>
    `rounded-full border px-3 py-1 text-xs font-semibold ${
      active ? "border-primary bg-primary text-primary-foreground" : "bg-card"
    }`;

  return (
    <StoreLayout>
      <div className="mx-auto max-w-7xl px-4 py-10">
        <h1 className="text-5xl font-bold uppercase">
          {unknownCategory ? "Category not found" : (cat?.name ?? "All products")}
        </h1>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link
            href="/shop"
            className={chip(!cat)}
            onClick={(e) => {
              e.preventDefault();
              updateFilters({ category: undefined });
            }}
          >
            All
          </Link>
          {cats.map((c) => (
            <Link
              key={c.id}
              href={`/shop?category=${c.slug}`}
              className={chip(cat?.id === c.id)}
              onClick={(e) => {
                e.preventDefault();
                updateFilters({ category: c.slug });
              }}
            >
              {c.name}
            </Link>
          ))}
        </div>
        {unknownCategory ? (
          <div className="mt-16 text-center">
            <p className="text-lg font-semibold">
              We couldn&rsquo;t find the category &ldquo;{category}&rdquo;.
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              It may have been renamed or removed. Browse the full catalog instead:
            </p>
            <Link
              href="/shop"
              onClick={(e) => {
                e.preventDefault();
                updateFilters({ category: undefined, size: undefined, max: undefined });
              }}
              className="mt-5 inline-flex items-center justify-center rounded-full bg-primary px-6 py-2.5 text-sm font-semibold uppercase tracking-wider text-primary-foreground hover:opacity-90"
            >
              Browse all products
            </Link>
          </div>
        ) : (
          <>
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm">
          <span className="font-semibold">Size:</span>
          <button className={chip(!size)} onClick={() => updateFilters({ size: undefined })}>
            Any
          </button>
          {SIZES.map((z) => (
            <button
              key={z}
              className={chip(size === z)}
              onClick={() => updateFilters({ size: z })}
            >
              {z}
            </button>
          ))}
          <select
            className="ml-auto rounded-md border bg-card px-2 py-1"
            value={max ?? ""}
            onChange={(e) => updateFilters({ max: e.target.value || undefined })}
          >
            <option value="">Any price</option>
            <option value="500">Under BDT 500</option>
            <option value="800">Under BDT 800</option>
            <option value="1000">Under BDT 1000</option>
          </select>
          <select
            className="rounded-md border bg-card px-2 py-1"
            value={sort}
            onChange={(e) => updateFilters({ sort: e.target.value })}
          >
            <option value="new">Newest</option>
            <option value="low">Price: low to high</option>
            <option value="high">Price: high to low</option>
          </select>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-4 md:grid-cols-4">
          {list.map((p) => (
            <ProductCard key={p.id} p={p} />
          ))}
        </div>
        {!isLoading && list.length === 0 && (
          <p className="mt-10 text-center text-muted-foreground">No products found.</p>
        )}
          </>
        )}
      </div>
    </StoreLayout>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<StoreLayout><div className="p-20 text-center">Loading…</div></StoreLayout>}>
      <ShopContent />
    </Suspense>
  );
}
