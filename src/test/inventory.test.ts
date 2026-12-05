import { describe, expect, it } from "vitest";
import { inventoryStatus, validInventory } from "@/lib/inventory";
import { visitorCount } from "@/lib/live-visitors";

describe("inventory alerts", () => {
  it("flags products at their low-stock threshold", () => { expect(inventoryStatus(10, 10)).toBe("low"); expect(inventoryStatus(11, 10)).toBe("healthy"); });
  it("distinguishes sold-out products", () => { expect(inventoryStatus(0, 10)).toBe("out"); });
  it("rejects negative or fractional inventory", () => { expect(validInventory(-1, 10)).toBe(false); expect(validInventory(2.5, 10)).toBe(false); expect(validInventory(5, -1)).toBe(false); expect(validInventory(5, 10)).toBe(true); });
});
describe("live shopper count", () => {
  it("counts a shopper once across multiple tabs", () => { expect(visitorCount({ a: [{}, {}], b: [{}], left: [] })).toBe(2); expect(visitorCount({})).toBe(0); });
});