-- 0011: Category-level default size charts.
-- Merchants can publish a per-category measurement chart from the admin
-- panel. The product page resolves: product.size_chart → primary category
-- size_chart → additional categories (by slug priority) → static default
-- curve (src/lib/size-charts.ts) → "see /size-guide".
alter table public.categories
  add column if not exists size_chart jsonb;
