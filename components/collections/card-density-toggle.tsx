"use client";

import { cn } from "cn";
import { LayoutGrid, RectangleVertical, StretchVertical, type LucideIcon } from "lucide-react";

import { setCardDensity, useCardDensity } from "@/lib/collections/client";
import type { CardDensity } from "@/lib/collections/types";

const OPTIONS: Array<{
  desktopIcon: LucideIcon;
  label: string;
  mobileIcon: LucideIcon;
  value: CardDensity;
}> = [
  {
    desktopIcon: StretchVertical,
    label: "Large image view",
    mobileIcon: RectangleVertical,
    value: "gallery",
  },
  {
    desktopIcon: LayoutGrid,
    label: "Compact grid view",
    mobileIcon: StretchVertical,
    value: "compact",
  },
];

export function CardDensityToggle({ className }: { className?: string }) {
  const density = useCardDensity();

  return (
    // The 36px targets overlap in the empty gap between the 20px glyphs, so the pair reads 8px apart.
    <div
      aria-label="Product grid density"
      className={cn("-space-x-2 flex shrink-0 items-center", className)}
      role="group"
    >
      {OPTIONS.map(({ desktopIcon: DesktopIcon, label, mobileIcon: MobileIcon, value }) => (
        <button
          aria-label={label}
          aria-pressed={density === value}
          className="focus-ring flex size-9 cursor-pointer items-center justify-center text-ink-muted transition-colors hover:bg-surface hover:text-ink data-[active=true]:bg-surface-strong data-[active=true]:text-ink-strong data-[active=true]:ring-1 data-[active=true]:ring-ink data-[active=true]:ring-inset"
          data-active={density === value}
          key={value}
          onClick={() => setCardDensity(value)}
          type="button"
        >
          <MobileIcon className="size-5 desktop:hidden" strokeWidth={1.5} />
          <DesktopIcon className="hidden size-5 desktop:block" strokeWidth={1.5} />
        </button>
      ))}
    </div>
  );
}
