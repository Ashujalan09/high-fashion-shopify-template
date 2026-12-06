"use server";

import { z } from "zod";

import { rememberCheckout } from "@/lib/cart/paid/server";
import { getCart } from "@/lib/cart/server";
import { getProductWithVariantsById } from "@/lib/product/server";
import { isSizeOption, sortSizeValues } from "@/lib/product/sizes";
import { withFallback } from "@/lib/shopify/errors/server";

const PRODUCT_ID = z
  .string()
  .max(128)
  .regex(/^gid:\/\/shopify\/Product\/\d+$/);

const LOAD_VARIANTS_INPUT = z.strictObject({ productId: PRODUCT_ID });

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

export async function loadCartLineVariantsAction(productId: string) {
  const parsed = LOAD_VARIANTS_INPUT.safeParse({ productId });
  if (!parsed.success) return null;

  const product = await getProductWithVariantsById({ id: parsed.data.productId });
  if (!product?.variants?.length) return null;

  return {
    options: product.options.map((option) => ({
      name: option.name,
      values: (isSizeOption(option.name) ? sortSizeValues(option.values) : option.values).map(
        (value) => ({
          image: value.image,
          name: value.name,
          swatch: value.swatch,
        }),
      ),
    })),
    variants: product.variants.map((variant) => ({
      availableForSale: variant.availableForSale,
      id: variant.id,
      quantityAvailable: variant.quantityAvailable ?? null,
      selectedOptions: variant.selectedOptions,
    })),
  };
}
