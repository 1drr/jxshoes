"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Minus,
  Plus,
  Star,
  CheckCircle2,
  Truck,
  RefreshCcw,
  ShieldCheck,
  Ruler,
  MessageCircle,
} from "lucide-react";
import { StoreLayout } from "@/components/store/StoreLayout";
import { ProductCard } from "@/components/store/ProductCard";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { finalPrice, productQuery, taka, categoriesQuery, productsQuery, publicSettingsQuery, type Category } from "@/lib/store";
import { DEFAULT_BRAND_NAME } from "@/lib/brand-defaults";
import {
  categoryIdsOfProduct,
  parseSizeChart,
  productCategoriesQuery,
  productReviewsQuery,
  relatedProducts,
  reviewStats,
  type Review,
} from "@/lib/catalog";
import { categoryDefaultChart } from "@/lib/size-charts";
import { useCart } from "@/lib/cart";
import { ProductPhoto } from "@/components/store/ProductPhoto";
import { trackPixel } from "@/lib/meta-pixel";

type DisplayReview = {
  id?: string;
  name: string;
  location: string;
  rating: number;
  date: string;
  comment: string;
  verified: boolean;
};

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export function ProductDetail({ slug }: { slug: string }) {
  const { data: p, isLoading } = useQuery(productQuery(slug));
  const cart = useCart();
  const router = useRouter();

  const [img, setImg] = useState(0);
  const [size, setSize] = useState("");
  const [color, setColor] = useState("");
  const [qty, setQty] = useState(1);

  const pid = p?.id;
  const pprice = p ? finalPrice(p) : 0;

  const { data: cats = [] } = useQuery(categoriesQuery);
  const { data: allProducts = [] } = useQuery(productsQuery);
  const { data: pairs = [] } = useQuery(productCategoriesQuery);
  const { data: settings } = useQuery(publicSettingsQuery);
  const { data: tableReviews = [] } = useQuery({
    ...productReviewsQuery(pid ?? ""),
    enabled: !!pid,
  });

  // Real reviews from the table; the description "Customer Feedback:" parser is
  // only a legacy fallback for products whose reviews were never seeded.
  const parsedFallback = useMemo<Review[]>(() => {
    if (!p?.description || tableReviews.length > 0) return [];
    const feedbackMatch = p.description.split(/Customer Feedback:\s*/i);
    if (!feedbackMatch[1]) return [];
    const lines = feedbackMatch[1]
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.startsWith("★"));
    return lines.map((line, idx) => {
      const clean = line.replace(/^★\s*"?/, "").replace(/"?\s*$/, "");
      const parts = clean.split(/[–—-]\s*/);
      const comment = parts[0]?.replace(/^"/, "").replace(/"$/, "").trim();
      const authorInfo = parts[1]?.trim() || "Verified Buyer, Dhaka";
      const [authorName, location] = authorInfo.split(",").map((s) => s.trim());
      return {
        id: `parsed-${idx}`,
        product_id: p.id,
        rating: 5,
        title: "",
        body: comment || "Great quality and fit. Highly recommended!",
        author_name: authorName || "Verified Customer",
        location: location || "Dhaka",
        verified: true,
        created_at: new Date(Date.now() - (idx + 1) * 86400000).toISOString(),
      };
    });
  }, [p, tableReviews.length]);

  const displayReviews: DisplayReview[] =
    tableReviews.length > 0
      ? tableReviews.map((r) => ({
          id: r.id,
          name: r.author_name,
          location: r.location,
          rating: r.rating,
          date: fmtDate(r.created_at),
          comment: r.body,
          verified: r.verified,
        }))
      : parsedFallback.map((r) => ({
          name: r.author_name,
          location: r.location,
          rating: r.rating,
          date: fmtDate(r.created_at),
          comment: r.body,
          verified: r.verified,
        }));

  const stats = reviewStats(tableReviews.length > 0 ? tableReviews : parsedFallback);

  useEffect(() => {
    if (pid) {
      trackPixel("ViewContent", {
        content_ids: [pid],
        content_type: "product",
        value: pprice,
        currency: "BDT",
      });
    }
  }, [pid, pprice]);

  if (isLoading) {
    return (
      <StoreLayout>
        <div className="p-20 text-center">Loading…</div>
      </StoreLayout>
    );
  }

  if (!p) {
    return (
      <StoreLayout>
        <div className="p-20 text-center">
          Product not found.{" "}
          <Link href="/shop" className="underline">
            Back to shop
          </Link>
        </div>
      </StoreLayout>
    );
  }

  const chosenColor = color || p.colors[0] || "";

  // Size chart chain: per-product → category (DB) chart → static curve → /size-guide.
  // Category charts are merchant-editable (admin → categories); the static
  // curve in size-charts.ts is the last resort when nothing is published.
  const productChart = parseSizeChart(p.size_chart);
  const catIds = categoryIdsOfProduct(p, pairs);
  const CHART_PRIORITY = ["henley", "polo", "t-shirts", "unisex", "men", "women"];
  // Primary category wins; the rest follow the apparel-curve priority.
  const catRank = (c: Category) => {
    if (c.id === p.category_id) return -1;
    const idx = CHART_PRIORITY.indexOf(c.slug);
    return idx >= 0 ? idx : 100;
  };
  const orderedCats = catIds
    .map((id) => cats.find((c) => c.id === id))
    .filter((c): c is Category => !!c)
    .sort((a, b) => catRank(a) - catRank(b));
  const chartCat = orderedCats.find((c) => parseSizeChart(c.size_chart)) ?? orderedCats[0];
  const dbCatChart = chartCat ? parseSizeChart(chartCat.size_chart) : null;
  const sizeChart = productChart ?? dbCatChart ?? categoryDefaultChart(chartCat?.slug);
  const related = relatedProducts(p, allProducts, pairs);

  const addToCart = () => {
    if (!size) {
      toast.error("Please select a size");
      return false;
    }
    cart.add({
      product_id: p.id,
      slug: p.slug,
      name: p.name,
      image: p.images[0] ?? "",
      price: finalPrice(p),
      size,
      color: chosenColor,
      quantity: qty,
    });
    trackPixel("AddToCart", {
      content_ids: [p.id],
      content_type: "product",
      value: finalPrice(p) * qty,
      currency: "BDT",
    });
    return true;
  };

  // "Share feedback" — WhatsApp deep link with prefilled product context.
  const waBrand = settings?.brand_name?.trim() || DEFAULT_BRAND_NAME;
  const waNumber = settings?.whatsapp_number?.replace(/[^\d]/g, "") || "";
  const feedbackHref = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    `Hi ${waBrand}! Here is my feedback for "${p.name}" (${taka(finalPrice(p))}):\n\n`
  )}`;

  return (
    <StoreLayout>
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 md:grid-cols-2">
        {/* Gallery */}
        <div>
          {p.images[img] ? (
            <ProductPhoto key={p.images[img]} src={p.images[img]} alt={p.name} />
          ) : (
            <div className="aspect-[4/5] rounded-md bg-muted" />
          )}
          {p.images.length > 1 && (
            <div className="mt-3 flex gap-2">
              {p.images.map((src, i) => (
                <button
                  key={src}
                  onClick={() => setImg(i)}
                  className={`size-16 overflow-hidden rounded border-2 ${
                    i === img ? "border-primary" : "border-transparent"
                  }`}
                >
                  <img src={src} alt="" className="size-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Details */}
        <div>
          <div className="flex items-center gap-1.5 text-amber-500 text-xs">
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                className={`size-3.5 ${
                  stats.count > 0 && i < Math.round(stats.avg) ? "fill-amber-500 text-amber-500" : "text-muted-foreground/40"
                }`}
              />
            ))}
            <span className="font-semibold text-foreground ml-1">
              {stats.count > 0 ? stats.avg.toFixed(1) : "New"}
            </span>
            <span className="text-muted-foreground">
              ({stats.count} {stats.count === 1 ? "review" : "reviews"})
            </span>
          </div>

          <h1 className="mt-2 text-4xl font-bold uppercase leading-none md:text-5xl">{p.name}</h1>

          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-3xl font-bold text-primary">{taka(finalPrice(p))}</span>
            {p.sale_price && (
              <span className="text-lg text-muted-foreground line-through">{taka(p.price)}</span>
            )}
            {p.sale_price && (
              <span className="rounded-md bg-sale/10 px-2 py-0.5 text-xs font-bold text-sale uppercase">
                Save {taka(p.price - p.sale_price)}
              </span>
            )}
          </div>

          {p.colors.length > 0 && (
            <div className="mt-6">
              <p className="mb-2 text-sm font-semibold">Color: {chosenColor}</p>
              <div className="flex flex-wrap gap-2">
                {p.colors.map((c) => (
                  <button
                    key={c}
                    onClick={() => setColor(c)}
                    className={`rounded-md border px-3 py-1.5 text-sm ${
                      chosenColor === c ? "border-primary bg-secondary font-semibold" : ""
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-semibold">Select Size</p>
              <Link
                href="/size-guide"
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary underline"
              >
                <Ruler className="size-3.5" /> Size Guide
              </Link>
            </div>
            <div className="flex flex-wrap gap-2">
              {p.sizes.map((s) => (
                <button
                  key={s}
                  onClick={() => setSize(s)}
                  className={`size-12 rounded-md border text-sm font-semibold transition ${
                    size === s ? "border-primary bg-primary text-primary-foreground" : "hover:border-foreground/40"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 flex items-center gap-4">
            <div className="flex items-center rounded-md border">
              <button
                className="p-3 hover:bg-muted"
                onClick={() => setQty(Math.max(1, qty - 1))}
                aria-label="Decrease quantity"
              >
                <Minus className="size-4" />
              </button>
              <span className="w-8 text-center font-semibold">{qty}</span>
              <button
                className="p-3 hover:bg-muted"
                onClick={() => setQty(Math.min(20, qty + 1))}
                aria-label="Increase quantity"
              >
                <Plus className="size-4" />
              </button>
            </div>
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              <span className="size-2 rounded-full bg-emerald-500" />
              {p.stock > 0 ? `${p.stock} units in stock` : "Sold out"}
            </span>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <Button
              variant="outline"
              size="lg"
              disabled={p.stock <= 0}
              className="uppercase tracking-wider"
              onClick={() => addToCart() && toast.success("Added to cart")}
            >
              Add to cart
            </Button>
            <Button
              size="lg"
              disabled={p.stock <= 0}
              className="uppercase tracking-wider"
              onClick={() => addToCart() && router.push("/checkout")}
            >
              Buy now
            </Button>
          </div>

          {/* Quick Value Badges */}
          <div className="mt-8 grid grid-cols-3 gap-2 border-y py-4 text-center text-[10px] sm:text-xs">
            <div className="flex flex-col items-center gap-1">
              <Truck className="size-4 text-primary" strokeWidth={1.5} />
              <span className="font-semibold">Nationwide Delivery</span>
              <span className="text-[10px] text-muted-foreground">24-48 Hours</span>
            </div>
            <div className="flex flex-col items-center gap-1 border-x px-1">
              <RefreshCcw className="size-4 text-primary" strokeWidth={1.5} />
              <span className="font-semibold">3-Day Exchange</span>
              <span className="text-[10px] text-muted-foreground">Doorstep Swap</span>
            </div>
            <div className="flex flex-col items-center gap-1">
              <ShieldCheck className="size-4 text-primary" strokeWidth={1.5} />
              <span className="font-semibold">Cash On Delivery</span>
              <span className="text-[10px] text-muted-foreground">Inspect on Delivery</span>
            </div>
          </div>

          <Accordion type="single" collapsible defaultValue="desc" className="mt-6">
            <AccordionItem value="desc">
              <AccordionTrigger>Product Description &amp; Fabric</AccordionTrigger>
              <AccordionContent className="whitespace-pre-line text-sm text-muted-foreground leading-relaxed">
                {p.description}
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="size">
              <AccordionTrigger>Size Chart (Inches)</AccordionTrigger>
              <AccordionContent>
                {sizeChart ? (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b font-semibold">
                          <tr>
                            <th className="py-2">Size</th>
                            <th className="py-2">Chest</th>
                            <th className="py-2">Length</th>
                            <th className="py-2">Shoulder</th>
                            <th className="py-2">Sleeve</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y text-muted-foreground">
                          {sizeChart.map((r) => (
                            <tr key={r.size}>
                              <td className="py-1.5 font-bold text-foreground">{r.size}</td>
                              <td className="py-1.5">{r.chest}&quot;</td>
                              <td className="py-1.5">{r.length}&quot;</td>
                              <td className="py-1.5">{r.shoulder}&quot;</td>
                              <td className="py-1.5">{r.sleeve}&quot;</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {!productChart && (
                      <p className="mt-2 text-[11px] italic text-muted-foreground">
                        {dbCatChart
                          ? `${chartCat?.name ?? "Category"} size guide.`
                          : `Standard ${chartCat?.name ?? "category"} fit curve.`}
                      </p>
                    )}
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No chart published for this product yet — see the{" "}
                    <Link href="/size-guide" className="text-primary underline">
                      complete size guide
                    </Link>{" "}
                    for measuring tips.
                  </p>
                )}
                <div className="mt-2 text-right">
                  <Link href="/size-guide" className="text-xs text-primary underline">
                    View complete measuring guide
                  </Link>
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section className="mx-auto max-w-6xl border-t px-4 py-16">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-1 text-amber-500 mb-1">
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  className={`size-4 ${
                    stats.count > 0 && i < Math.round(stats.avg)
                      ? "fill-amber-500 text-amber-500"
                      : "text-muted-foreground/40"
                  }`}
                />
              ))}
              <span className="ml-2 font-display text-2xl font-bold text-foreground">
                {stats.count > 0 ? `${stats.avg.toFixed(1)} / 5.0` : "New"}
              </span>
              <span className="text-xs text-muted-foreground ml-1">
                ({stats.count} Customer {stats.count === 1 ? "Review" : "Reviews"})
              </span>
            </div>
            <h2 className="text-3xl font-bold uppercase md:text-4xl">
              Customer Feedback
            </h2>
          </div>

          {waNumber && (
            <a
              href={feedbackHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-md border border-input bg-background px-8 text-sm font-medium shadow-xs transition hover:bg-accent"
            >
              <MessageCircle className="size-4" /> Share feedback
            </a>
          )}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
          {displayReviews.slice(0, 12).map((r, idx) => (
            <div key={r.id ?? idx} className="rounded-lg border bg-card p-5 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex text-amber-500">
                  {[...Array(r.rating)].map((_, i) => (
                    <Star key={i} className="size-3.5 fill-amber-500 text-amber-500" />
                  ))}
                </div>
                <span className="text-[11px] text-muted-foreground">{r.date}</span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-foreground/80 italic">
                &ldquo;{r.comment}&rdquo;
              </p>
              <div className="mt-4 border-t pt-3 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold">{r.name}</p>
                  <p className="text-[10px] text-muted-foreground">{r.location}</p>
                </div>
                {r.verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                    <CheckCircle2 className="size-3" /> Verified
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
        {displayReviews.length === 0 && (
          <p className="mt-8 text-center text-sm text-muted-foreground">
            No reviews published for this product yet
            {waNumber ? (
              <>
                {" — be the first to "}
                <a href={feedbackHref} target="_blank" rel="noopener noreferrer" className="text-primary underline">
                  share feedback on WhatsApp
                </a>
                .
              </>
            ) : (
              "."
            )}
          </p>
        )}
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mx-auto max-w-6xl border-t px-4 py-16">
          <div className="flex items-end justify-between gap-4">
            <h2 className="text-2xl font-bold uppercase md:text-3xl">You May Also Like</h2>
            <Link href="/shop" className="text-xs font-semibold text-primary underline">
              View all
            </Link>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
            {related.map((rp) => (
              <ProductCard key={rp.id} p={rp} />
            ))}
          </div>
        </section>
      )}
    </StoreLayout>
  );
}
