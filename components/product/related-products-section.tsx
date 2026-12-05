import { Suspense } from "react";

import { ProductCard, ProductCardSkeleton } from "@/components/product-card/product-card";
import type { ProductCard as ProductCardType } from "@/lib/product/types";

const ROW_CLASS =
  "scrollbar-hide flex snap-x snap-mandatory gap-0 overflow-x-auto desktop:grid desktop:grid-cols-4 desktop:overflow-visible";

function RelatedProductsSectionSkeleton({ limit }: { limit: number }) {
  return (
    <div className="grid gap-2.5 py-10 desktop:gap-5 desktop:py-20" data-slot="related-products">
      <h2 className="type-meta-semibold px-(--gutter) text-ink">you may also like</h2>
      <div className={ROW_CLASS}>
        {Array.from({ length: limit }, (_, index) => (
          <ProductCardSkeleton
            className="w-[180.75px] shrink-0 desktop:w-auto desktop:[&>div:first-child]:mx-auto desktop:[&>div:first-child]:h-[447px] desktop:[&>div:first-child]:w-[250px]"
            key={index}
          />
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
      <div className={ROW_CLASS}>
        {related.slice(0, limit).map((product) => (
          <ProductCard
            className="w-[180.75px] shrink-0 snap-start desktop:w-auto desktop:[&>div:first-child]:mx-auto desktop:[&>div:first-child]:h-[447px] desktop:[&>div:first-child]:w-[250px] [&>div:first-child]:aspect-[2/3] [&_h3]:whitespace-normal [&_h3_span]:overflow-visible [&_h3_span]:whitespace-normal"
            imageSizes="(min-width: 1100px) 250px, 181px"
            key={product.id}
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
