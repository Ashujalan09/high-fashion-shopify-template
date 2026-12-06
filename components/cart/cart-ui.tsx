import { Suspense } from "react";

import { CartMobileBarSpacer } from "./mobile-bar-spacer";
import { CartNotifications } from "./notifications";
import { CartOverlay } from "./overlay";

export function CartUI() {
  return (
    <>
      <CartNotifications />
      <CartOverlay description="Review your bag items and proceed to checkout" title="Bag" />
      <Suspense fallback={null}>
        <CartMobileBarSpacer />
      </Suspense>
    </>
  );
}
