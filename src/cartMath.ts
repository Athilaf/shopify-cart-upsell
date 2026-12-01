export interface ShippingProgress {
  percent: number;
  remainingCents: number;
  qualifies: boolean;
}

export interface UpsellCandidate {
  id: string;
  title: string;
  priceCents: number;
}

/**
 * All money amounts are integer cents — Shopify's own cart/line-item APIs use cents, and mixing
 * in floats here is exactly how off-by-one-cent progress bars happen in real themes.
 */
export function shippingProgress(cartTotalCents: number, thresholdCents: number): ShippingProgress {
  if (thresholdCents <= 0) {
    throw new Error("thresholdCents must be positive");
  }

  const remainingCents = Math.max(thresholdCents - cartTotalCents, 0);
  const percent = Math.min((cartTotalCents / thresholdCents) * 100, 100);

  return { percent, remainingCents, qualifies: remainingCents === 0 };
}

/**
 * Picks the single product to show in the "add this to get free shipping" upsell slot.
 *
 * Heuristic: the cheapest candidate that still crosses the remaining amount — enough to tip the
 * cart over the threshold without pushing an unnecessarily expensive item. If nothing crosses it,
 * fall back to the most expensive candidate, since that's still the best progress available.
 */
export function pickUpsellProduct(
  remainingCents: number,
  candidates: UpsellCandidate[],
): UpsellCandidate | null {
  if (remainingCents <= 0 || candidates.length === 0) {
    return null;
  }

  const qualifying = candidates
    .filter((c) => c.priceCents >= remainingCents)
    .sort((a, b) => a.priceCents - b.priceCents || a.id.localeCompare(b.id));

  if (qualifying.length > 0) {
    return qualifying[0];
  }

  return [...candidates].sort(
    (a, b) => b.priceCents - a.priceCents || a.id.localeCompare(b.id),
  )[0];
}
