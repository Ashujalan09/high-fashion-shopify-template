import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { TrackingPage } from "@/components/orders/tracking-page";
import { TrackingSkeleton } from "@/components/orders/tracking-skeleton";
import { requireCustomerSession } from "@/lib/auth/server";
import { buildOrderTrackingView } from "@/lib/orders";
import { decodeShopifyId } from "@/lib/shopify/id/server";
import { fetchCustomerOrder, getCustomerProfile } from "@/lib/shopify/operations/customer/server";

export const metadata: Metadata = {
  title: "Order tracking",
  robots: { index: false, follow: false },
};

export default function OrderTrackingRoute({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<TrackingSkeleton />}>
      <OrderTrackingContent params={params} />
    </Suspense>
  );
}

async function OrderTrackingContent({ params }: { params: Promise<{ id: string }> }) {
  await requireCustomerSession();
  const { id } = await params;
  // Dynamic segments arrive percent-encoded; the Customer Account API needs the raw GID.
  const orderId = decodeShopifyId(id);
  if (!orderId.startsWith("gid://")) notFound();
  // The profile fetch must share the order return path, or a token refresh during an action lands on Profile.
  const returnTo = `/account/orders/${encodeURIComponent(orderId)}`;

  const [order, profile] = await Promise.all([
    fetchCustomerOrder(orderId),
    getCustomerProfile(returnTo),
  ]);
  if (!order) notFound();

  return (
    <TrackingPage
      email={profile?.email ?? null}
      order={order}
      view={buildOrderTrackingView(order)}
    />
  );
}
