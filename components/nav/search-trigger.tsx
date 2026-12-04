"use client";

import { Search as SearchIcon, X as CloseIcon } from "lucide-react";
import { usePathname } from "next/navigation";

import { NAV_ITEM_CLASS } from "./nav-chip";

const SEARCH_SIBLING_DIM_CLASS =
  "group-has-[nav:focus-within]/navleft:text-ink-muted group-has-[nav:hover]/navleft:text-ink-muted";

const ICON_CLASS = "focus-ring flex size-9 items-center justify-center text-ink desktop:hidden";
const TEXT_CLASS = `${NAV_ITEM_CLASS} ${SEARCH_SIBLING_DIM_CLASS}`;

interface SearchTriggerProps {
  onOpenChange: (open: boolean) => void;
  open: boolean;
  variant: "icon" | "text";
}

// The control holds its slot; an open panel swaps it for a close button instead of moving the exit.
export function SearchTrigger({ onOpenChange, open, variant }: SearchTriggerProps) {
  const pathname = usePathname();
  const className = variant === "icon" ? ICON_CLASS : TEXT_CLASS;

  function preload() {
    void import("@/components/search/search-explorer");
  }

  if (pathname === "/search") {
    return (
      <button
        aria-controls="nav-search-panel"
        aria-label={variant === "icon" ? "Search" : undefined}
        className={className}
        data-slot="search-trigger"
        onClick={() => document.getElementById("search-input")?.focus()}
        onFocus={preload}
        onPointerEnter={preload}
        type="button"
      >
        {variant === "icon" ? <SearchIcon className="size-5" strokeWidth={1.5} /> : "Search"}
      </button>
    );
  }

  return (
    <button
      aria-controls="nav-search-panel"
      aria-expanded={open}
      aria-label={open || variant === "icon" ? (open ? "Close search" : "Search") : undefined}
      className={className}
      data-open={open}
      data-slot="search-trigger"
      onClick={() => onOpenChange(!open)}
      onFocus={preload}
      onPointerEnter={preload}
      type="button"
    >
      {open ? (
        <CloseIcon className="size-5" strokeWidth={1.5} />
      ) : variant === "icon" ? (
        <SearchIcon className="size-5" strokeWidth={1.5} />
      ) : (
        "Search"
      )}
    </button>
  );
}
