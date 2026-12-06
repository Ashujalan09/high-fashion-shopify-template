import type { Metadata } from "next";
import { Suspense } from "react";

import { CartViewedTracker } from "@/components/analytics/trackers";
import { CartAccountBalance } from "@/components/cart/account-balance";
import { CartPageContent, CartPageSkeleton } from "@/components/cart/cart-page";
import { CartRecommendations } from "@/components/cart/recommendations";
import { CartSignIn } from "@/components/cart/sign-in";

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Bag",
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default function CartPage() {
  return (
    <>
      <CartViewedTracker />
      <Suspense fallback={<CartPageSkeleton />}>
        <CartPageContent
          accountBalance={
            <Suspense fallback={null}>
              <CartAccountBalance />
            </Suspense>
          }
          signIn={
            <Suspense fallback={null}>
              <CartSignIn />
            </Suspense>
          }
        />
      </Suspense>
      <CartRecommendations />
    </>
  );
}
