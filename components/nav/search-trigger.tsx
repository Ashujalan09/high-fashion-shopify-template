"use client";

import { Search as SearchIcon } from "lucide-react";
import { usePathname } from "next/navigation";

import { NAV_ITEM_CLASS } from "./nav-chip";

const SEARCH_SIBLING_DIM_CLASS =
  "group-has-[nav:focus-within]/navleft:text-ink-muted group-has-[nav:hover]/navleft:text-ink-muted";

const ICON_CLASS = "focus-ring flex size-9 items-center justify-center text-ink desktop:hidden";

interface SearchTriggerProps {
  onOpen: () => void;
  open: boolean;
  variant: "icon" | "text";
}

// The overlay is the search entry everywhere; on the results page the control returns to its input.
export function SearchTrigger({ onOpen, open, variant }: SearchTriggerProps) {
  const pathname = usePathname();

  function handleClick() {
    if (pathname === "/search") {
      document.getElementById("search-input")?.focus();
      return;
    }
    onOpen();
  }

  function preload() {
    void import("@/components/search/search-explorer");
  }

  if (variant === "icon") {
    return (
      <button
        aria-controls="nav-search-panel"
        aria-label="Search"
        className={ICON_CLASS}
        onClick={handleClick}
        onFocus={preload}
        onPointerEnter={preload}
        type="button"
      >
        <SearchIcon className="size-5" strokeWidth={1.5} />
      </button>
    );
  }

  return (
    <button
      aria-controls="nav-search-panel"
      className={`${NAV_ITEM_CLASS} ${SEARCH_SIBLING_DIM_CLASS} data-[open=true]:after:scale-x-100`}
      data-open={open}
      onClick={handleClick}
      onFocus={preload}
      onPointerEnter={preload}
      type="button"
    >
      Search
    </button>
  );
}
