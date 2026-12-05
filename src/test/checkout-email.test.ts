import { describe, expect, it } from "vitest";
import { customerEmailSchema } from "../lib/checkout-validation";

describe("Customer email at checkout", () => {
  it("requires a valid customer email", () => {
    expect(customerEmailSchema.safeParse("").success).toBe(false);
    expect(customerEmailSchema.safeParse("not-an-email").success).toBe(false);
    expect(customerEmailSchema.safeParse("shopper@example.com").success).toBe(true);
  });
  it("normalizes the email saved with the order", () => {
    expect(customerEmailSchema.parse(" Shopper@Example.com ")).toBe("shopper@example.com");
  });
});