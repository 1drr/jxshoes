"use client";

import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { StoreLayout } from "@/components/store/StoreLayout";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { taka } from "@/lib/store";

export default function CartPage() {
  const { items, setQty, remove, subtotal } = useCart();

  return (
    <StoreLayout>
      <div className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="text-5xl font-bold uppercase">Your cart</h1>
        {items.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-muted-foreground">Your cart is empty.</p>
            <Button asChild className="mt-4">
              <Link href="/shop">Continue shopping</Link>
            </Button>
          </div>
        ) : (
          <>
            <ul className="mt-8 divide-y border-y">
              {items.map((it, i) => (
                <li key={`${it.product_id}-${it.size}-${it.color}`} className="flex gap-4 py-4">
                  <img src={it.image} alt={it.name} className="h-24 w-20 rounded object-cover" />
                  <div className="flex-1">
                    <Link href={`/product/${it.slug}`} className="font-semibold">
                      {it.name}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      Size {it.size}
                      {it.color && ` · ${it.color}`}
                    </p>
                    <div className="mt-2 flex items-center rounded-md border w-fit">
                      <button
                        className="p-2"
                        onClick={() => setQty(i, it.quantity - 1)}
                        aria-label="Less"
                      >
                        <Minus className="size-3" />
                      </button>
                      <span className="w-6 text-center text-sm">{it.quantity}</span>
                      <button
                        className="p-2"
                        onClick={() => setQty(i, it.quantity + 1)}
                        aria-label="More"
                      >
                        <Plus className="size-3" />
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-col items-end justify-between">
                    <span className="font-bold">{taka(it.price * it.quantity)}</span>
                    <button
                      onClick={() => remove(i)}
                      aria-label="Remove"
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex items-center justify-between text-lg">
              <span>Subtotal</span>
              <span className="font-bold">{taka(subtotal)}</span>
            </div>
            <Button asChild size="lg" className="mt-6 w-full uppercase tracking-wider">
              <Link href="/checkout">Checkout</Link>
            </Button>
          </>
        )}
      </div>
    </StoreLayout>
  );
}
