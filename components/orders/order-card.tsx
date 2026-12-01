import { Button } from "@/components/ui/button";
import { Link } from "@/components/ui/link";
import { formatOrderDate, getOrderItemSummary, getOrderMeta } from "@/lib/customer";
import type { CustomerOrderListRow } from "@/lib/customer/types";
import { formatPrice } from "@/lib/money";
import { getOrderDeliveredAt, getOrderStage } from "@/lib/orders";

interface OrderCardProps {
  order: CustomerOrderListRow;
  primaryAction?: boolean;
}

export function OrderCard({ order, primaryAction = false }: OrderCardProps) {
  const stage = getOrderStage(order);
  const deliveredAt = getOrderDeliveredAt(order);
  const meta = getOrderMeta(order);
  const itemSummary = [
    getOrderItemSummary(order),
    stage === "delivered" && deliveredAt ? `Delivered ${formatOrderDate(deliveredAt)}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <article className="grid gap-4 border border-ink-strong p-6">
      <div className="grid gap-1">
        <h2 className="type-h4 text-ink-strong">{order.name}</h2>
        <p className="type-body-sm text-ink-muted">{meta}</p>
      </div>
      <p className="type-body-sm text-ink-strong">{itemSummary}</p>
      <div className="flex flex-col gap-1 desktop:flex-row desktop:items-baseline desktop:justify-between">
        <span className="type-body-sm text-ink-muted">Order total</span>
        <span className="type-body-sm text-ink-strong">{formatPrice(order.totalPrice)}</span>
      </div>
      <Button
        className="w-full"
        render={<Link href={`/account/orders/${encodeURIComponent(order.id)}`} />}
        size="xl"
        variant={primaryAction ? "emphasis" : "outlineStrong"}
      >
        {stage === "cancelled" ? "View Order" : "Track Order"}
      </Button>
    </article>
  );
}
