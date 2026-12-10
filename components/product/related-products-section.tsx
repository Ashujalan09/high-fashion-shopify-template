import { Suspense } from "react";

import { ProductCard, ProductCardSkeleton } from "@/components/product-card/product-card";
import type { ProductCard as ProductCardType } from "@/lib/product/types";

// Mirrors the browse grid so recommendations keep the catalogue's card width, ratio and gutters.
const RELATED_GRID_CLASS =
  "grid grid-cols-2 gap-x-0 gap-y-6 pt-4 tablet:grid-cols-3 desktop:grid-cols-4 desktop:gap-y-30 desktop:pt-10";

const RELATED_CARD_CLASS =
  "[&>div:last-child]:px-6 [&>div:last-child]:pt-2 desktop:[&>div:last-child]:pt-6 [&_h3]:whitespace-normal [&_h3_span]:overflow-visible [&_h3_span]:whitespace-normal";

function RelatedProductsSectionSkeleton({ limit }: { limit: number }) {
  return (
    <div className="grid gap-2.5 py-10 desktop:gap-5 desktop:py-20" data-slot="related-products">
      <h2 className="type-meta-semibold px-(--gutter) text-ink">you may also like</h2>
      <div className={RELATED_GRID_CLASS}>
        {Array.from({ length: limit }, (_, index) => (
          <ProductCardSkeleton className={RELATED_CARD_CLASS} key={index} />
        ))}
      </div>
    </div>
  );
}

async function Render({
  limit,
  productsPromise,
}: {
  limit: number;
  productsPromise: Promise<ProductCardType[]>;
}) {
  const related = await productsPromise;
  if (related.length === 0) return null;
  return (
    <div className="grid gap-2.5 py-10 desktop:gap-5 desktop:py-20" data-slot="related-products">
      <h2 className="type-meta-semibold px-(--gutter) text-ink">you may also like</h2>
      <div className={RELATED_GRID_CLASS}>
        {related.slice(0, limit).map((product) => (
          <ProductCard
            className={RELATED_CARD_CLASS}
            key={product.id}
            morph
            outOfStockText="Out of stock"
            product={product}
            showActions={false}
            showSwatches={false}
          />
        ))}
      </div>
    </div>
  );
}

export function RelatedProductsSection({
  limit,
  productsPromise,
}: {
  limit: number;
  productsPromise: Promise<ProductCardType[]>;
}) {
  return (
    <Suspense fallback={<RelatedProductsSectionSkeleton limit={limit} />}>
      <Render limit={limit} productsPromise={productsPromise} />
    </Suspense>
  );
}
