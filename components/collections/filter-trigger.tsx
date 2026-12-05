"use client";

import { useCollection } from "@shopify/hydrogen/react";
import { cn } from "cn";
import type { ComponentProps } from "react";

export function FilterTrigger({ className, ...props }: ComponentProps<"button">) {
  const activeCount = useCollection((state) => state.filters.length);
  const active = activeCount > 0;

  return (
    <button
      {...props}
      aria-label={active ? `Filter, ${activeCount} active` : "Filter"}
      className={cn(
        "type-caption focus-ring flex h-9 min-w-9 cursor-pointer items-center justify-center gap-2 px-2 transition-colors",
        active ? "bg-ink text-inverse" : "bg-transparent text-ink hover:text-ink-strong",
        className,
      )}
      data-active={active}
      data-slot="filter-trigger"
      type="button"
    >
      <span>Filter</span>
      {active ? (
        <span className="type-label flex size-5 items-center justify-center rounded-full bg-paper text-ink tabular-nums">
          {activeCount}
        </span>
      ) : null}
    </button>
  );
}
