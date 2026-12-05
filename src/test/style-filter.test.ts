import { describe, expect, it } from "vitest";
import { dhakaDayRange, dhakaToday, eligibleProducts } from "@/lib/style-filter";

const base = { active: true, stock: 5, sizes: ["M", "L"], price: 1000, sale_price: null };
const items = [
  { ...base, id: "a" },
  { ...base, id: "b", price: 2000 },
  { ...base, id: "c", stock: 0 },
  { ...base, id: "d", sizes: ["S"] },
  { ...base, id: "e", active: false },
  { ...base, id: "f", price: 2000, sale_price: 1400 },
];

describe("style finder catalog rules", () => {
  it("excludes products over budget, using sale price", () => {
    expect(eligibleProducts(items, { maxBudget: 1500 }).map((p) => p.id)).toEqual(["a", "d", "f"]);
  });
  it("excludes sold-out and hidden products", () => {
    expect(eligibleProducts(items, {}).map((p) => p.id)).not.toContain("c");
    expect(eligibleProducts(items, {}).map((p) => p.id)).not.toContain("e");
  });
  it("keeps only products in the requested size", () => {
    expect(eligibleProducts(items, { size: "s" }).map((p) => p.id)).toEqual(["d"]);
  });
});

describe("dashboard date range", () => {
  it("uses the Dhaka calendar day", () => {
    expect(dhakaDayRange("2026-10-17")).toEqual({
      start: "2026-10-16T18:00:00.000Z",
      end: "2026-10-17T18:00:00.000Z",
    });
  });
  it("today follows Dhaka time", () => {
    expect(dhakaToday(new Date("2026-10-16T22:45:00Z"))).toBe("2026-10-17");
  });
});
