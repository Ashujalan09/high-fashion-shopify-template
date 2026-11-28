"use client";

import type { CartErrorGroup } from "@shopify/hydrogen";
import { AlertTriangle, X } from "lucide-react";
import { useState } from "react";

import { useCart } from "@/lib/cart/client";

interface CartWarningsProps {
  lineId?: string;
}

const UNAVAILABLE_CODES = new Set([
  "MERCHANDISE_NOT_ENOUGH_STOCK",
  "MERCHANDISE_OUT_OF_STOCK",
  "PRODUCT_UNAVAILABLE_IN_BUYER_LOCATION",
]);

export function CartWarnings({ lineId }: CartWarningsProps) {
  return lineId ? <LineWarning lineId={lineId} /> : <CartLevelWarnings />;
}

// A row only needs its own error group, so it reads that one entry and no cart-wide state.
function LineWarning({ lineId }: { lineId: string }) {
  const group = useCart((state) => state.errors.lines.get(lineId));
  if (!group) return null;
  return <CartWarningMessages key={JSON.stringify([lineId, group])} group={group} />;
}

function CartLevelWarnings() {
  const errors = useCart((state) => state.errors);
  const lines = useCart((state) => state.data.lines.nodes);
  const visibleLineIds = new Set(lines.filter((line) => line.quantity > 0).map((line) => line.id));
  const groups = [
    errors.cart,
    ...Array.from(errors.lines.entries())
      .filter(([id]) => !visibleLineIds.has(id))
      .map(([, group]) => group),
  ];
  const group = {
    userErrors: groups.flatMap((entry) => entry?.userErrors ?? []),
    warnings: groups.flatMap((entry) => entry?.warnings ?? []),
  };
  if (!group.userErrors.length && !group.warnings.length) return null;
  return <CartWarningMessages key={JSON.stringify([null, group])} group={group} />;
}

function CartWarningMessages({ group }: { group: CartErrorGroup }) {
  const [dismissed, setDismissed] = useState(false);
  if (dismissed) return null;
  const messages = [...group.userErrors, ...group.warnings];
  const heading = group.userErrors.length
    ? "We couldn't update your cart"
    : group.warnings.some((warning) => UNAVAILABLE_CODES.has(warning.code))
      ? "Some items are unavailable"
      : "Your cart was updated";
  return (
    <div
      role={group.userErrors.length ? "alert" : "status"}
      className="type-body-sm border border-rule bg-surface px-3 py-2.5 text-ink"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
        <div className="grid flex-1 gap-1">
          <p className="type-h4">{heading}</p>
          <ul className="grid gap-0.5 text-ink-muted">
            {messages.map((message, index) => (
              <li key={`${message.code}:${index}`}>{message.message}</li>
            ))}
          </ul>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss"
          className="focus-ring inline-flex size-9 shrink-0 cursor-pointer items-center justify-center hover:bg-rule"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
