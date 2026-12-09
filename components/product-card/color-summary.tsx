"use client";

import { useSelectedColor } from "@/components/product-card/color-switch";
import { Price } from "@/components/product/price";
import { applyCardColor, getProductStatusBadge } from "@/lib/product";
import type { ProductCard as ProductCardType } from "@/lib/product/types";

function useShownProduct(product: ProductCardType) {
  const selected = useSelectedColor();
  const color = selected ? product.colors?.find((entry) => entry.name === selected) : undefined;
  return color ? applyCardColor(product, color) : product;
}

interface ColorAwareBadgeProps {
  outOfStockText: string;
  product: ProductCardType;
}

export function ColorAwareBadge({ outOfStockText, product }: ColorAwareBadgeProps) {
  const shown = useShownProduct(product);
  const badge = getProductStatusBadge(shown);
  if (!badge) return null;
  return (
    <span
      className="type-label absolute top-2 left-2 z-10 flex min-h-6 items-center border border-rule bg-paper/95 px-2 text-ink-strong"
      data-slot="product-badge"
    >
      {badge.tone === "sold-out" ? outOfStockText : badge.label}
    </span>
  );
}

interface ColorAwarePriceProps {
  layout: "browse" | "compact";
  product: ProductCardType;
}

export function ColorAwarePrice({ layout, product }: ColorAwarePriceProps) {
  const shown = useShownProduct(product);
  const compareAt = shown.compareAtPrice;
  const markedDown = Boolean(compareAt && Number(compareAt.amount) > Number(shown.price.amount));

  if (layout === "compact") {
    return (
      <Price
        amount={shown.price.amount}
        className="type-label text-ink"
        currencyCode={shown.price.currencyCode}
      />
    );
  }

  return (
    <>
      {shown.maxPrice.amount !== shown.price.amount ? (
        <span className="type-body-sm text-ink-muted">From</span>
      ) : null}
      <Price
        amount={shown.price.amount}
        className="type-body-sm text-ink"
        currencyCode={shown.price.currencyCode}
      />
      {markedDown && compareAt ? (
        <Price
          amount={compareAt.amount}
          className="type-body-sm text-ink-muted line-through"
          currencyCode={compareAt.currencyCode}
        />
      ) : null}
    </>
  );
}
