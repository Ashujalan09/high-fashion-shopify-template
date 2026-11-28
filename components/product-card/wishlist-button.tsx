"use client";

import { cn } from "cn";
import { Bookmark } from "lucide-react";

import type { ProductCard } from "@/lib/product/types";
import { toggleWishlist, useIsWishlisted } from "@/lib/wishlist/client";

interface WishlistButtonProps {
  product: ProductCard;
  variant?: "card" | "inline";
}

export function WishlistButton({ product, variant = "card" }: WishlistButtonProps) {
  const saved = useIsWishlisted(product.id);
  return (
    <button
      aria-label={
        saved ? `Remove ${product.title} from wishlist` : `Save ${product.title} to wishlist`
      }
      aria-pressed={saved}
      className={cn(
        "focus-ring z-10 flex cursor-pointer items-center justify-center text-ink",
        variant === "card"
          ? "absolute bottom-2 left-2 size-11 bg-paper/90 opacity-0 backdrop-blur-sm transition-opacity duration-(--motion-base) ease-(--ease-standard) group-has-[:focus-visible]/card:opacity-100 group-hover/card:opacity-100 hover:bg-paper focus-visible:opacity-100 pointer-coarse:opacity-100"
          : "relative -mr-1.5 size-10 shrink-0",
      )}
      onClick={(event) => {
        // A pointer click keeps focus, and the next keypress would turn focus-visible on and re-reveal the card.
        if (event.detail > 0) event.currentTarget.blur();
        toggleWishlist(product);
      }}
      title={saved ? "Remove from wishlist" : "Save to wishlist"}
      type="button"
    >
      <Bookmark
        className={variant === "card" ? "size-4.5" : "size-5"}
        fill={saved ? "currentColor" : "none"}
        strokeWidth={1.25}
      />
    </button>
  );
}
