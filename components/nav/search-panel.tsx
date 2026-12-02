"use client";

import { Dialog } from "@base-ui/react/dialog";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import { Container } from "@/components/ui/container";

import { NAV_ITEM_CLASS } from "./nav-chip";

// The explorer and its predictive-search provider stay out of the shell bundle until the panel opens.
const SearchExplorer = dynamic(
  () => import("@/components/search/search-explorer").then((module) => module.SearchExplorer),
  {
    loading: () => <div aria-busy="true" className="h-[348px]" />,
    ssr: false,
  },
);

const SEARCH_SIBLING_DIM_CLASS =
  "group-has-[nav:focus-within]/navleft:text-ink-muted group-has-[nav:hover]/navleft:text-ink-muted";

interface SearchPanelProps {
  onOpenChange: (open: boolean) => void;
  open: boolean;
}

export function SearchPanel({ onOpenChange, open }: SearchPanelProps) {
  const pathname = usePathname();
  const onSearchPage = pathname === "/search";
  const previousPathname = useRef(pathname);

  useEffect(() => {
    function handleShortcut(event: globalThis.KeyboardEvent) {
      if (event.key !== "k" || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      if (onSearchPage) {
        document.getElementById("search-input")?.focus();
        return;
      }
      onOpenChange(!open);
    }
    document.addEventListener("keydown", handleShortcut);
    return () => document.removeEventListener("keydown", handleShortcut);
  }, [onSearchPage, open, onOpenChange]);

  useEffect(() => {
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;
    if (open) onOpenChange(false);
  }, [onOpenChange, open, pathname]);

  if (onSearchPage) {
    return (
      <button
        className={`${NAV_ITEM_CLASS} ${SEARCH_SIBLING_DIM_CLASS} underline underline-offset-4`}
        onClick={() => document.getElementById("search-input")?.focus()}
        type="button"
      >
        Search
      </button>
    );
  }

  return (
    <Dialog.Root modal={false} onOpenChange={onOpenChange} open={open}>
      <Dialog.Trigger
        render={
          <button
            aria-controls="nav-search-panel"
            className={`${NAV_ITEM_CLASS} ${SEARCH_SIBLING_DIM_CLASS} data-[open=true]:after:scale-x-100`}
            data-open={open}
            onFocus={() => void import("@/components/search/search-explorer")}
            onPointerEnter={() => void import("@/components/search/search-explorer")}
            type="button"
          >
            Search
          </button>
        }
      />
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-x-0 top-(--header-bar-h) bottom-0 z-(--z-overlay) bg-black/20 transition-opacity duration-(--motion-base) ease-(--ease-standard) data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
        <Dialog.Popup
          aria-label="Search"
          className="fixed inset-x-0 top-(--header-bar-h) z-(--z-overlay) max-h-[calc(100dvh_-_var(--header-bar-h))] overflow-y-auto overscroll-contain bg-paper outline-none transition-[clip-path,opacity] duration-(--motion-long) ease-(--ease-standard) [clip-path:inset(0_0_0_0)] data-ending-style:opacity-0 data-ending-style:[clip-path:inset(0_0_100%_0)] data-starting-style:opacity-0 data-starting-style:[clip-path:inset(0_0_100%_0)] motion-reduce:transition-none"
          id="nav-search-panel"
          role="dialog"
        >
          <Dialog.Title className="sr-only">Search</Dialog.Title>
          <Container className="max-w-[1440px] pt-5 pb-10 desktop:pt-10 desktop:pb-20">
            <SearchExplorer
              autoFocus
              inputId="search-drawer-input"
              onClose={() => onOpenChange(false)}
            />
          </Container>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
