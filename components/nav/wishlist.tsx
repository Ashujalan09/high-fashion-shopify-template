"use client";

import { Heart } from "lucide-react";

import { Link } from "@/components/ui/link";
import { useWishlistItems } from "@/lib/wishlist/client";

import { NAV_CHIP_CLASS } from "./nav-chip";

const MOBILE_WISHLIST_CLASS =
  "focus-ring relative flex size-9 items-center justify-center text-ink desktop:hidden";
const MOBILE_BADGE_CLASS =
  "absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-ink px-1 text-xs leading-none text-inverse tabular-nums";

export function NavWishlist() {
  const items = useWishlistItems();
  const count = items?.length ?? 0;
  const label = count > 0 ? `Wishlist (${count})` : "Wishlist";

  return (
    <>
      {count > 0 ? (
        <Link aria-label={label} className={MOBILE_WISHLIST_CLASS} href="/account/wishlist">
          <Heart className="size-5" strokeWidth={1.5} />
          <span aria-hidden="true" className={MOBILE_BADGE_CLASS}>
            {count > 99 ? "99+" : count}
          </span>
        </Link>
      ) : null}
      <Link
        aria-label={label}
        className={`${NAV_CHIP_CLASS} hidden desktop:flex`}
        href="/account/wishlist"
      >
        {label}
      </Link>
    </>
  );
}
