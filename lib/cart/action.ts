"use server";

import { rememberCheckout } from "@/lib/cart/paid/server";
import { getCart } from "@/lib/cart/server";
import { withFallback } from "@/lib/shopify/errors/server";

// Shopify keeps the myshopify host in cart.checkoutUrl when a custom primary domain is set.
const CHECKOUT_DOMAIN = process.env.SHOPIFY_CHECKOUT_DOMAIN;

function withCheckoutDomain(checkoutUrl: string | null): string | null {
  if (!checkoutUrl || !CHECKOUT_DOMAIN) return checkoutUrl;
  try {
    const url = new URL(checkoutUrl);
    url.host = CHECKOUT_DOMAIN;
    return url.toString();
  } catch {
    return checkoutUrl;
  }
}

export async function prepareCheckoutAction(): Promise<{
  checkoutUrl: string | null;
}> {
  const cart = await withFallback(getCart(), undefined);

  if (cart) {
    // A failed marker must not block checkout; the webhook still records the paid cart.
    try {
      await rememberCheckout(
        cart.id,
        cart.lines.nodes.map((line) => ({ id: line.id, quantity: line.quantity })),
      );
    } catch (error) {
      console.error("Checkout cart snapshot failed", error);
    }
  }

  return { checkoutUrl: withCheckoutDomain(cart?.checkoutUrl ?? null) };
}
