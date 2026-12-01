import { describe, expect, it } from "vitest";
import { pickUpsellProduct, shippingProgress } from "../src/cartMath";

describe("shippingProgress", () => {
  it("reports partial progress below the threshold", () => {
    const result = shippingProgress(3000, 5000);
    expect(result).toEqual({ percent: 60, remainingCents: 2000, qualifies: false });
  });

  it("qualifies exactly at the threshold", () => {
    const result = shippingProgress(5000, 5000);
    expect(result).toEqual({ percent: 100, remainingCents: 0, qualifies: true });
  });

  it("caps percent at 100 once past the threshold", () => {
    const result = shippingProgress(9000, 5000);
    expect(result).toEqual({ percent: 100, remainingCents: 0, qualifies: true });
  });

  it("handles an empty cart", () => {
    const result = shippingProgress(0, 5000);
    expect(result).toEqual({ percent: 0, remainingCents: 5000, qualifies: false });
  });

  it("rejects a non-positive threshold", () => {
    expect(() => shippingProgress(100, 0)).toThrow();
  });
});

describe("pickUpsellProduct", () => {
  const candidates = [
    { id: "c", title: "Candle", priceCents: 1200 },
    { id: "b", title: "Tote bag", priceCents: 1800 },
    { id: "a", title: "Scarf", priceCents: 2500 },
  ];

  it("returns null once the cart already qualifies", () => {
    expect(pickUpsellProduct(0, candidates)).toBeNull();
  });

  it("returns null with no candidates", () => {
    expect(pickUpsellProduct(1500, [])).toBeNull();
  });

  it("picks the cheapest candidate that crosses the remaining amount", () => {
    const pick = pickUpsellProduct(1500, candidates);
    expect(pick?.id).toBe("b"); // 1800 is the cheapest that is >= 1500
  });

  it("picks the exact match when one candidate equals the remaining amount", () => {
    const pick = pickUpsellProduct(1800, candidates);
    expect(pick?.id).toBe("b");
  });

  it("falls back to the most expensive candidate when none would cross the threshold", () => {
    const pick = pickUpsellProduct(5000, candidates);
    expect(pick?.id).toBe("a"); // nothing reaches 5000; 2500 is the best available progress
  });

  it("breaks price ties by id for a deterministic result", () => {
    const tied = [
      { id: "z", title: "Z", priceCents: 1500 },
      { id: "y", title: "Y", priceCents: 1500 },
    ];
    expect(pickUpsellProduct(1000, tied)?.id).toBe("y");
  });
});
