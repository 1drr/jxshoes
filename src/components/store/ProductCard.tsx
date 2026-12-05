"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { taka, finalPrice, type Product } from "@/lib/store";
import { useCart } from "@/lib/cart";
import { trackPixel } from "@/lib/meta-pixel";

export function ProductCard({ p }: { p: Product }) {
  const cart = useCart();
  const [added, setAdded] = useState(false);
  const off = p.sale_price ? Math.round((1 - Number(p.sale_price) / Number(p.price)) * 100) : 0;

  const addToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (p.stock <= 0) {
      toast.error("This item is sold out");
      return;
    }
    cart.add({
      product_id: p.id,
      slug: p.slug,
      name: p.name,
      image: p.images[0] ?? "",
      price: finalPrice(p),
      size: p.sizes[0] ?? "",
      color: p.colors[0] ?? "",
      quantity: 1,
    });
    trackPixel("AddToCart", {
      content_ids: [p.id],
      content_type: "product",
      value: finalPrice(p),
      currency: "BDT",
    });
    setAdded(true);
    toast.success(`${p.name} added to cart`);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <div className="group relative flex flex-col overflow-hidden rounded-xl border bg-card shadow-xs transition duration-300 hover:-translate-y-0.5 hover:shadow-md">
      <Link
        href={`/product/${p.slug}`}
        aria-label={p.name}
        className="relative block aspect-[4/5] overflow-hidden rounded-t-xl bg-muted"
      >
        {p.images[0] && (
          <img
            src={p.images[0]}
            alt={p.name}
            loading="lazy"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = "/images/p-tee-teal.jpg";
            }}
            className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        )}
        {off > 0 && (
          <span className="absolute left-2 top-2 rounded-full bg-sale px-2 py-0.5 text-xs font-bold text-primary-foreground">
            -{off}%
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col p-3">
        <Link href={`/product/${p.slug}`} className="text-sm font-semibold tracking-normal transition-colors hover:text-primary">
          {p.name}
        </Link>
        <div className="mt-1 flex items-center gap-2 text-sm">
          <span className="font-bold text-primary">{taka(p.sale_price ?? p.price)}</span>
          {p.sale_price && <span className="text-muted-foreground line-through">{taka(p.price)}</span>}
        </div>
        <button
          type="button"
          onClick={addToCart}
          disabled={p.stock <= 0}
          className={`mt-3 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all active:scale-[0.98] ${
            p.stock <= 0
              ? "cursor-not-allowed bg-muted text-muted-foreground"
              : added
                ? "bg-emerald-600 text-white"
                : "bg-primary text-primary-foreground hover:bg-primary/90"
          }`}
        >
          {p.stock <= 0 ? (
            "Sold out"
          ) : added ? (
            <>
              <Check className="size-3.5" /> Added
            </>
          ) : (
            <>
              <ShoppingBag className="size-3.5" strokeWidth={1.75} /> Add to cart
            </>
          )}
        </button>
      </div>
    </div>
  );
}
