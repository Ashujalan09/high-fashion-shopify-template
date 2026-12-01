import { ShoppingBag } from "lucide-react";

import { getCart } from "@/lib/cart/server";
import { withFallback } from "@/lib/shopify/errors/server";

import { CartIconClient } from "./cart-client";
import { NAV_CHIP_CLASS } from "./nav-chip";

export async function CartIcon() {
  const cart = await withFallback(getCart(), undefined);
  return <CartIconClient cartLabel="Bag" initialCart={cart ?? null} />;
}

export function CartIconFallback() {
  return (
    <>
      <span
        aria-hidden="true"
        className="flex size-9 items-center justify-center text-ink desktop:hidden"
      >
        <ShoppingBag className="size-5" strokeWidth={1.5} />
      </span>
      <span aria-hidden="true" className={`${NAV_CHIP_CLASS} hidden desktop:flex`}>
        Bag
      </span>
    </>
  );
}
