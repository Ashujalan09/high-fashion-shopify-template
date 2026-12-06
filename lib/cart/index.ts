import type { Money } from "@/lib/money/types";
import type { ProductCard } from "@/lib/product/types";
import { resizedImageUrl } from "@/lib/shopify/transforms/product";

import type { CartLine } from "./types";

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

// Wishlist storage takes a product card; a cart line carries enough of the product and its variant price to rebuild one.
export function cartLineProductCard(line: CartLine): ProductCard | null {
  const merchandise = line.merchandise;
  const product = merchandise?.product;
  if (
    !merchandise ||
    typeof product?.id !== "string" ||
    typeof product.handle !== "string" ||
    typeof product.title !== "string"
  ) {
    return null;
  }

  const image = merchandise.image?.url
    ? {
        altText: merchandise.image.altText || product.title,
        height: merchandise.image.height ?? 0,
        url: merchandise.image.url,
        width: merchandise.image.width ?? 0,
      }
    : null;

  return {
    availableForSale: line.quantity > 0,
    compareAtPrice: line.cost.compareAtAmountPerQuantity ?? undefined,
    defaultVariantSelectedOptions: merchandise.selectedOptions,
    featuredImage: image,
    handle: product.handle,
    id: product.id,
    images: image ? [image] : undefined,
    isGiftCard: false,
    maxPrice: line.cost.amountPerQuantity,
    price: line.cost.amountPerQuantity,
    productType: typeof product.productType === "string" ? product.productType : undefined,
    title: product.title,
    vendor: typeof product.vendor === "string" ? product.vendor : undefined,
  };
}
