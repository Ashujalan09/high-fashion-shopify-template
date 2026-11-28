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
  { ssr: false },
);

const SEARCH_SIBLING_DIM_CLASS =
  "group-has-[nav:focus-within]/navleft:text-ink-muted group-has-[nav:hover]/navleft:text-ink-muted";

interface SearchModalProps {
  onOpenChange: (open: boolean) => void;
  open: boolean;
}

export function SearchModal({ onOpenChange, open }: SearchModalProps) {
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

  // The search page is the search experience; the nav item yields to its input.
  if (onSearchPage) {
    return (
      <button
        className={`${NAV_ITEM_CLASS} ${SEARCH_SIBLING_DIM_CLASS}`}
        onClick={() => document.getElementById("search-input")?.focus()}
        type="button"
      >
        Search
      </button>
    );
  }

  return (
    <Dialog.Root onOpenChange={onOpenChange} open={open}>
      <Dialog.Trigger
        render={
          <button
            className={`${NAV_ITEM_CLASS} ${SEARCH_SIBLING_DIM_CLASS} ${open ? "invisible pointer-events-none" : ""}`}
            type="button"
          >
            Search
          </button>
        }
      />
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-(--z-overlay) bg-black/20 transition-opacity duration-(--motion-base) ease-(--ease-standard) data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
        <Dialog.Popup
          aria-modal="true"
          className="fixed inset-x-0 top-(--header-bar-h) bottom-0 z-(--z-overlay) flex flex-col overflow-y-auto overscroll-contain bg-paper outline-none"
          role="dialog"
        >
          <Dialog.Title className="sr-only">Search</Dialog.Title>
          <Container className="max-w-[1440px] pt-(--page-top) pb-10 desktop:pt-20 desktop:pb-20">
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
