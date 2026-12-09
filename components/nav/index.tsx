import { Suspense } from "react";

import { shopConfig } from "@/lib/config";
import { getSupportWhatsApp } from "@/lib/contact/server";

import { NavAccount, NavAccountFallback } from "./account";
import { CartIcon, CartIconFallback } from "./cart";
import { ContactDrawer } from "./contact-drawer";
import { NavChrome } from "./nav-chrome";
import { NavWishlist } from "./wishlist";

export async function Nav() {
  const whatsapp = await getSupportWhatsApp();

  return (
    <NavChrome
      actions={
        <>
          {shopConfig.auth.isEnabled ? <NavWishlist /> : null}
          <Suspense fallback={<CartIconFallback />}>
            <CartIcon />
          </Suspense>
          <ContactDrawer whatsapp={whatsapp} />
          {shopConfig.auth.isEnabled && (
            <Suspense fallback={<NavAccountFallback />}>
              <NavAccount />
            </Suspense>
          )}
        </>
      }
      mobileActions={
        <>
          <Suspense fallback={<CartIconFallback />}>
            <CartIcon />
          </Suspense>
          {shopConfig.auth.isEnabled ? <NavWishlist /> : null}
          {shopConfig.auth.isEnabled && (
            <Suspense fallback={<NavAccountFallback />}>
              <NavAccount />
            </Suspense>
          )}
        </>
      }
      searchEnabled={shopConfig.search.isEnabled}
    />
  );
}
