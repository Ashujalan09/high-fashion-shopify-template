"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Search as SearchIcon } from "lucide-react";
import { usePathname } from "next/navigation";

import { NAV_ITEM_CLASS } from "./nav-chip";
import { searchDialog } from "./search-dialog";

const SEARCH_SIBLING_DIM_CLASS =
  "group-has-[nav:focus-within]/navleft:text-ink-muted group-has-[nav:hover]/navleft:text-ink-muted";

const ICON_CLASS = "focus-ring flex size-9 items-center justify-center text-ink desktop:hidden";
const TEXT_CLASS = `${NAV_ITEM_CLASS} ${SEARCH_SIBLING_DIM_CLASS} data-[open=true]:after:scale-x-100`;

interface SearchTriggerProps {
  open: boolean;
  variant: "icon" | "text";
}

// Pressing the header control again closes the panel; on the results page it returns to the input.
export function SearchTrigger({ open, variant }: SearchTriggerProps) {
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
    <Dialog.Trigger
      aria-label={variant === "icon" ? "Search" : undefined}
      className={className}
      data-open={open}
      data-slot="search-trigger"
      handle={searchDialog}
      onFocus={preload}
      onPointerEnter={preload}
    >
      {variant === "icon" ? <SearchIcon className="size-5" strokeWidth={1.5} /> : "Search"}
    </Dialog.Trigger>
  );
}
