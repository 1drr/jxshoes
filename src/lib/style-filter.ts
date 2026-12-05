export type CatalogItem = {
  id: string;
  price: number | string;
  sale_price: number | string | null;
  sizes: string[];
  stock: number;
  active: boolean;
};

export const itemPrice = (p: Pick<CatalogItem, "price" | "sale_price">) => Number(p.sale_price ?? p.price);

/** Products a shopper may be offered: active, in stock, within budget, in their size. */
export function eligibleProducts<T extends CatalogItem>(items: T[], opts: { size?: string | null; maxBudget?: number | null }) {
  const size = opts.size?.trim().toUpperCase();
  return items.filter(
    (p) =>
      p.active &&
      p.stock > 0 &&
      (!opts.maxBudget || itemPrice(p) <= opts.maxBudget) &&
      (!size || p.sizes.some((s) => s.toUpperCase() === size)),
  );
}

/** Dhaka (UTC+6) calendar day → UTC ISO range [start, end). */
export function dhakaDayRange(date: string) {
  const start = new Date(`${date}T00:00:00+06:00`);
  const end = new Date(start.getTime() + 86400000);
  return { start: start.toISOString(), end: end.toISOString() };
}

export function dhakaToday(now = new Date()) {
  return new Date(now.getTime() + 6 * 3600000).toISOString().slice(0, 10);
}
