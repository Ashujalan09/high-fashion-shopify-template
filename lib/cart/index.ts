import type { Money } from "@/lib/money/types";
import { resizedImageUrl } from "@/lib/shopify/transforms/product";

// Promotion threshold in store currency. The delivery charge itself comes from Shopify at checkout.
export const FREE_SHIPPING_THRESHOLD = 10_000;

export function getFreeShippingStatus(
  subtotal: string,
  currencyCode: string,
  format: (money: Money) => string,
) {
  const value = Number(subtotal);
  const remaining = Math.max(0, FREE_SHIPPING_THRESHOLD - value);
  return {
    message:
      remaining === 0
        ? "Congratulations! You qualify for free shipping."
        : `You're ${format({ amount: remaining.toFixed(2), currencyCode })} away from free shipping.`,
    progress: Math.min(100, (value / FREE_SHIPPING_THRESHOLD) * 100),
    remaining,
  };
}

// Hydrogen returns merchandise images at their original width while product queries ask Shopify for a
// bounded one, so an unbounded URL would cache a second copy and make the optimizer fetch the original.
export function cartLineImageUrl(image: { url: string; width?: number | null }) {
  return resizedImageUrl(image.url, image.width ?? 0);
}
