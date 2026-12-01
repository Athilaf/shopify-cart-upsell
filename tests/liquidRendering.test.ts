import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Liquid } from "liquidjs";
import { describe, expect, it } from "vitest";

const here = dirname(fileURLToPath(import.meta.url));
const snippetsDir = join(here, "..", "liquid", "snippets");

// `money` is provided by Shopify itself in a real theme (formats integer cents using the shop's
// currency settings); it isn't part of core Liquid, so liquidjs doesn't ship it. This shim is
// intentionally simple (USD, two decimals) — enough to render and assert on the snippets outside
// of an actual store, not a reimplementation of Shopify's real currency formatting.
const engine = new Liquid();
engine.registerFilter("money", (cents: number) => `$${(cents / 100).toFixed(2)}`);

function renderSnippet(name: string, context: Record<string, unknown>): Promise<string> {
  const template = readFileSync(join(snippetsDir, name), "utf-8");
  return engine.parseAndRender(template, context);
}

describe("cart-progress-bar.liquid", () => {
  it("shows the remaining amount when under the threshold", async () => {
    const html = await renderSnippet("cart-progress-bar.liquid", {
      cart: { total_price: 3000 },
      settings: { free_shipping_threshold: 5000 },
    });

    expect(html).toContain("Add $20.00 more for free shipping");
    expect(html).toContain('data-percent="60"');
  });

  it("shows the unlocked message once the cart qualifies", async () => {
    const html = await renderSnippet("cart-progress-bar.liquid", {
      cart: { total_price: 6000 },
      settings: { free_shipping_threshold: 5000 },
    });

    expect(html).toContain("You've unlocked free shipping!");
    expect(html).toContain('data-percent="100"');
    expect(html).not.toContain("more for free shipping");
  });

  it("falls back to the default threshold when the theme setting is missing", async () => {
    const html = await renderSnippet("cart-progress-bar.liquid", {
      cart: { total_price: 0 },
      settings: {},
    });

    expect(html).toContain("Add $50.00 more for free shipping");
  });
});

describe("cart-upsell.liquid", () => {
  it("renders nothing when there is no upsell product", async () => {
    const html = await renderSnippet("cart-upsell.liquid", { upsell_product: null });
    expect(html.trim()).toBe("");
  });

  it("renders the suggested product when present", async () => {
    const html = await renderSnippet("cart-upsell.liquid", {
      upsell_product: { id: "gid://shopify/Product/1", title: "Tote bag", price: 1800 },
    });

    expect(html).toContain("Tote bag");
    expect(html).toContain("$18.00");
    expect(html).toContain('data-product-id="gid://shopify/Product/1"');
  });
});
