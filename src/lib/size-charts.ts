import type { SizeChartRow } from "./catalog";

// JxShoes v2 — Phase 2.5: shared size charts.
// Single source of truth for the static /size-guide page and the
// per-category default used on the product page when a product has
// no custom size_chart.

export const TEE_CHART: SizeChartRow[] = [
  { size: "S", chest: "38", length: "27", shoulder: "17", sleeve: "7.5" },
  { size: "M", chest: "40", length: "28", shoulder: "18", sleeve: "8.0" },
  { size: "L", chest: "42", length: "29", shoulder: "19", sleeve: "8.5" },
  { size: "XL", chest: "44", length: "30", shoulder: "20", sleeve: "9.0" },
  { size: "XXL", chest: "46", length: "31", shoulder: "21", sleeve: "9.5" },
];

export const POLO_CHART: SizeChartRow[] = [
  { size: "M", chest: "40", length: "28", shoulder: "17.5", sleeve: "8.25" },
  { size: "L", chest: "42", length: "29", shoulder: "18.5", sleeve: "8.75" },
  { size: "XL", chest: "44", length: "30", shoulder: "19.5", sleeve: "9.25" },
  { size: "XXL", chest: "46", length: "31", shoulder: "20.5", sleeve: "9.75" },
];

export const HENLEY_CHART: SizeChartRow[] = [
  { size: "S", chest: "38", length: "27.5", shoulder: "17", sleeve: "8.0" },
  { size: "M", chest: "40", length: "28.5", shoulder: "18", sleeve: "8.5" },
  { size: "L", chest: "42", length: "29.5", shoulder: "19", sleeve: "9.0" },
  { size: "XL", chest: "44", length: "30.5", shoulder: "20", sleeve: "9.5" },
  { size: "XXL", chest: "46", length: "31.5", shoulder: "21", sleeve: "10.0" },
];

/** Category slug → default chart. Apparel-category slugs map to their curve;
 *  demographic categories (men/women/unisex) fall back to the tee curve. */
export const CATEGORY_DEFAULT_CHARTS: Record<string, SizeChartRow[]> = {
  "t-shirts": TEE_CHART,
  polo: POLO_CHART,
  henley: HENLEY_CHART,
  men: TEE_CHART,
  women: TEE_CHART,
  unisex: TEE_CHART,
};

export const categoryDefaultChart = (slug?: string | null): SizeChartRow[] | null =>
  slug ? CATEGORY_DEFAULT_CHARTS[slug] ?? null : null;
