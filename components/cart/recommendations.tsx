import { Suspense } from "react";

import { ProductCard, ProductCardSkeleton } from "@/components/product-card/product-card";
import { Container } from "@/components/ui/container";
import { Skeleton } from "@/components/ui/skeleton";
import { getCart } from "@/lib/cart/server";
import { getAllProductsResults } from "@/lib/collections/server";
import { getProductRecommendations } from "@/lib/product/server";
import type { ProductCard as ProductCardData } from "@/lib/product/types";

const ROW_CLASS =
  "scrollbar-hide flex snap-x snap-mandatory gap-0 overflow-x-auto desktop:grid desktop:grid-cols-4 desktop:overflow-visible";
const CARD_CLASS = "w-[180.75px] shrink-0 snap-start desktop:w-auto";

export function CartRecommendations() {
  return (
    <Suspense fallback={<CartRecommendationsSkeleton />}>
      <CartRecommendationsContent />
    </Suspense>
  );
}

async function CartRecommendationsContent() {
  const cart = await getCart();
  const line = cart?.lines.nodes.find((cartLine) => cartLine.quantity > 0) ?? cart?.lines.nodes[0];
  if (!line) return null;

  const handle = line.merchandise?.product.handle;
  const currentProductId =
    typeof line.merchandise?.product.id === "string" ? line.merchandise.product.id : undefined;
  const products: ProductCardData[] = [];

  if (handle) {
    try {
      const related = await getProductRecommendations({ handle, intent: "RELATED" });
      addProducts(products, related, currentProductId);
    } catch {
      // Catalog recommendations are optional; the product index below still fills the rail.
    }
  }

  if (products.length < 4) {
    try {
      const { products: allProducts } = await getAllProductsResults();
      addProducts(products, allProducts, currentProductId);
    } catch {
      return null;
    }
  }

  const visibleProducts = products.slice(0, 4);
  if (visibleProducts.length === 0) return null;

  return (
    <section aria-label="You may also like" className="pt-10 pb-10 desktop:mt-6 desktop:py-20">
      <Container className="mb-2.5 max-w-[1440px] desktop:mb-5">
        <h2 className="type-control text-ink">you may also like</h2>
      </Container>
      <div className={ROW_CLASS}>
        {visibleProducts.map((product) => (
          <ProductCard
            captionLayout="row"
            className={CARD_CLASS}
            imageSizes="(min-width: 1100px) 250px, 181px"
            key={product.id}
            loading="lazy"
            product={product}
            showActions={false}
            showSwatches={false}
            variant="cart"
          />
        ))}
      </div>
    </section>
  );
}

function addProducts(
  target: ProductCardData[],
  candidates: ProductCardData[],
  excludeId: string | undefined,
) {
  const seen = new Set(target.map((product) => product.id));
  for (const product of candidates) {
    if (!product.availableForSale || product.id === excludeId || seen.has(product.id)) continue;
    seen.add(product.id);
    target.push(product);
    if (target.length === 4) return;
  }
}

function CartRecommendationsSkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="You may also like"
      className="pt-10 pb-10 desktop:mt-6 desktop:py-20"
    >
      <Container className="mb-2.5 max-w-[1440px] desktop:mb-5">
        <Skeleton className="h-4 w-32" />
      </Container>
      <div className={ROW_CLASS}>
        {Array.from({ length: 4 }, (_, index) => (
          <ProductCardSkeleton className={CARD_CLASS} key={index} variant="cart" />
        ))}
      </div>
    </section>
  );
}
