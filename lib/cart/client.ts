"use client";

import { createCartComponents } from "@shopify/hydrogen/react";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";

import { useAgentCartPending } from "@/lib/agent/cart/client";
import { prepareCheckoutAction } from "@/lib/cart/action";

import type { cartHandlers } from "./request";

const CHECKOUT_PENDING_KEY = "cart:checkout-pending";

function markCheckoutPending() {
  try {
    window.sessionStorage.setItem(CHECKOUT_PENDING_KEY, "1");
  } catch {
    // Storage can be unavailable in private modes; checkout still proceeds.
  }
}

function consumeCheckoutPending(): boolean {
  try {
    const pending = window.sessionStorage.getItem(CHECKOUT_PENDING_KEY) === "1";
    if (pending) window.sessionStorage.removeItem(CHECKOUT_PENDING_KEY);
    return pending;
  } catch {
    return false;
  }
}

export const { CartProvider, useCart, useCartActions, useCartForm, useSuspenseCart } =
  createCartComponents<typeof cartHandlers>();

export function useCheckoutReturnReload() {
  useEffect(() => {
    const reloadIfCheckoutReturned = (event: PageTransitionEvent) => {
      // A bfcache restore keeps the pre-checkout cart in memory; reload to read the paid state.
      if (consumeCheckoutPending() && event.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", reloadIfCheckoutReturned);
    return () => window.removeEventListener("pageshow", reloadIfCheckoutReturned);
  }, []);
}

export function useCartMutating() {
  return useCart((state) =>
    Boolean(
      state.pending.attributes ||
      state.pending.cost ||
      state.pending.discountCodes.size ||
      state.pending.lines.size ||
      state.pending.note,
    ),
  );
}

export function useCheckout() {
  const agentPending = useAgentCartPending();
  const cartState = useCart((state) => state);
  const { data: cart, loading, revalidating } = cartState;
  const cartMutating = useCartMutating();
  const isCartMutating = Boolean(agentPending || cartMutating);
  const isUpdatingCart = Boolean(isCartMutating || loading || revalidating);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const checkoutErrorId = useId();
  const attempt = useRef<object | null>(null);
  const latestCartState = useRef(cartState);
  const isCheckoutDisabled = isUpdatingCart || isCheckingOut || cart.totalQuantity === 0;

  useLayoutEffect(() => {
    latestCartState.current = cartState;
    if (attempt.current && isUpdatingCart) {
      attempt.current = null;
      setIsCheckingOut(false);
      setCheckoutError(
        "Your cart changed. Wait for it to finish updating, then try checkout again.",
      );
    }
  }, [cartState, isUpdatingCart]);

  useEffect(() => {
    const resetCheckout = () => {
      attempt.current = null;
      setIsCheckingOut(false);
      setCheckoutError(null);
    };
    window.addEventListener("pageshow", resetCheckout);
    return () => {
      attempt.current = null;
      window.removeEventListener("pageshow", resetCheckout);
    };
  }, []);

  async function handleCheckout() {
    if (isCheckoutDisabled || attempt.current) return;
    const currentAttempt = {};
    attempt.current = currentAttempt;
    setCheckoutError(null);
    setIsCheckingOut(true);

    try {
      const { checkoutUrl } = await prepareCheckoutAction();
      if (attempt.current !== currentAttempt) return;
      if (latestCartState.current.data !== cart) {
        setCheckoutError("Your cart changed. Please try checkout again.");
      } else if (!checkoutUrl) {
        setCheckoutError("Checkout is unavailable. Refresh your cart and try again.");
      } else {
        markCheckoutPending();
        window.location.href = checkoutUrl;
        return;
      }
    } catch {
      if (attempt.current !== currentAttempt) return;
      setCheckoutError("We couldn't start checkout. Please try again.");
    }

    attempt.current = null;
    setIsCheckingOut(false);
  }

  return {
    checkoutError,
    checkoutErrorId,
    handleCheckout,
    isCartMutating,
    isCheckingOut,
    isCheckoutDisabled,
  };
}

interface CartLineVariantUpdate {
  attributes?: Array<{ key: string; value: string }>;
  lineId: string;
  merchandiseId: string;
  quantity: number;
  sellingPlanId?: string;
}

// Hydrogen cart forms have no merchandiseId intent; the JSON handler accepts the same line update the form protocol cannot express.
export async function updateCartLineVariant({
  attributes,
  lineId,
  merchandiseId,
  quantity,
  sellingPlanId,
}: CartLineVariantUpdate): Promise<{ message?: string; ok: boolean }> {
  try {
    const response = await fetch("/api/cart", {
      body: JSON.stringify({
        lines: [
          {
            id: lineId,
            merchandiseId,
            quantity,
            ...(attributes?.length ? { attributes } : {}),
            ...(sellingPlanId ? { sellingPlanId } : {}),
          },
        ],
      }),
      headers: { "content-type": "application/json" },
      method: "POST",
    });
    const payload = (await response.json().catch(() => null)) as {
      error?: string;
      userErrors?: Array<{ message?: string }>;
      warnings?: Array<{ message?: string }>;
    } | null;

    if (!response.ok) {
      return {
        message: payload?.error ?? "We couldn't update this item. Please try again.",
        ok: false,
      };
    }

    const message = payload?.userErrors?.[0]?.message;
    if (message) return { message, ok: false };

    return { message: payload?.warnings?.[0]?.message, ok: true };
  } catch {
    return { message: "We couldn't update this item. Please try again.", ok: false };
  }
}
