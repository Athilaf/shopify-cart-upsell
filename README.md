# Shopify Cart Upsell

A Shopify cart drawer pattern that nudges toward free shipping instead of just showing a static
total: a progress bar that fills as the cart grows, and a single upsell suggestion picked to be
just enough to cross the free-shipping line — not the most expensive item that happens to be in
stock.

Real Liquid snippets, rendered and tested headlessly (no live store, no Shopify CLI) via
[`liquidjs`](https://liquidjs.com/), plus the pure TypeScript logic that drives the AJAX-updated
drawer after an add-to-cart.

## The upsell decision

```mermaid
flowchart TD
    A[Cart total changes] --> B{At or past threshold?}
    B -- Yes --> C[Show free shipping unlocked]
    B -- No --> D[remaining = threshold minus total]
    D --> E{Any candidate priced at least remaining?}
    E -- Yes --> F[Pick the cheapest qualifying candidate]
    E -- No --> G[Pick the most expensive candidate]
    F --> H[Render cart-upsell.liquid]
    G --> H
```

The heuristic (`src/cartMath.ts`, `pickUpsellProduct`) deliberately avoids two bad defaults:
suggesting the cheapest item in the catalog (it won't cross the threshold) or the most expensive
one available (it oversells and looks greedy). It picks the cheapest item that still gets the
customer to free shipping.

## How the drawer updates without a page reload

```mermaid
sequenceDiagram
    actor Shopper
    participant Theme JS
    participant Shopify /cart.js
    participant cartMath.ts
    participant Liquid snippets

    Shopper->>Theme JS: Add to cart
    Theme JS->>Shopify /cart.js: POST /cart/add.js
    Shopify /cart.js-->>Theme JS: updated cart (total_price, items)
    Theme JS->>cartMath.ts: shippingProgress(total, threshold)
    Theme JS->>cartMath.ts: pickUpsellProduct(remaining, candidates)
    cartMath.ts-->>Theme JS: percent, remaining, upsell product
    Theme JS->>Liquid snippets: re-render cart-progress-bar + cart-upsell
    Liquid snippets-->>Shopper: drawer updates in place
```

On first page load the same values are computed server-side in Liquid (`divided_by`, `minus`,
`at_most` — no JS needed yet); after that, every add-to-cart re-renders through the JS layer
without a full page reload. Same math, two render paths — which is exactly why the math lives in
one tested module instead of being duplicated by hand in Liquid and JS.

## A real gap this project surfaces: `money` isn't core Liquid

Shopify's `| money` filter — used everywhere in real themes to format cents as currency — is
provided by the Shopify platform itself, not by the Liquid template language. `liquidjs` (the
standalone engine used here to test the snippets outside of a store) doesn't ship it. The test
suite registers a small shim (`tests/liquidRendering.test.ts`) to render these snippets headlessly
— deliberately simple (USD, two decimals), not a reimplementation of Shopify's real currency
formatting, which also handles multi-currency and locale.

## What's tested

- `tests/cartMath.test.ts` — the pure decision logic: partial progress, exactly-at-threshold,
  past-threshold capping, picking a qualifying candidate vs. falling back when none exist,
  deterministic tie-breaking.
- `tests/liquidRendering.test.ts` — the actual `.liquid` snippets, rendered through `liquidjs`
  with a Shopify-shaped `cart` object, asserting on the real HTML output (remaining-amount copy,
  the unlocked state, the upsell product markup).

## Stack

TypeScript, Vitest, `liquidjs` for standalone Liquid rendering — no Shopify CLI, no live store,
no API credentials required to build or test any of this.

## Running locally

```bash
npm install
npm test        # 16 tests, logic + real Liquid rendering
npm run build    # type-check
```
