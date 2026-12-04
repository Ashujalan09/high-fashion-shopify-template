"use client";

import { Dialog } from "@base-ui/react/dialog";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import { Container } from "@/components/ui/container";

import { searchDialog } from "./search-dialog";

// The explorer and its predictive-search provider stay out of the shell bundle until the panel opens.
const SearchExplorer = dynamic(
  () => import("@/components/search/search-explorer").then((module) => module.SearchExplorer),
  {
    loading: () => <div aria-busy="true" className="h-[348px]" />,
    ssr: false,
  },
);

interface SearchPanelProps {
  onOpenChange: (open: boolean) => void;
  open: boolean;
}

function restoreSearchFocus() {
  const triggers = document.querySelectorAll<HTMLElement>('[data-slot="search-trigger"]');
  for (const trigger of triggers) {
    if (trigger.getClientRects().length > 0) return trigger;
  }
  return null;
}

export function SearchPanel({ onOpenChange, open }: SearchPanelProps) {
  const pathname = usePathname();
  const previousPathname = useRef(pathname);

  useEffect(() => {
    function handleShortcut(event: globalThis.KeyboardEvent) {
      if (event.key !== "k" || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      if (pathname === "/search") {
        document.getElementById("search-input")?.focus();
        return;
      }
      onOpenChange(!open);
    }
    document.addEventListener("keydown", handleShortcut);
    return () => document.removeEventListener("keydown", handleShortcut);
  }, [onOpenChange, open, pathname]);

  useEffect(() => {
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;
    if (open) onOpenChange(false);
  }, [onOpenChange, open, pathname]);

  return (
    <Dialog.Root handle={searchDialog} modal={false} onOpenChange={onOpenChange} open={open}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-x-0 top-(--header-bar-h) bottom-0 z-(--z-overlay) bg-black/20 transition-opacity duration-(--motion-base) ease-(--ease-standard) data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
        <Dialog.Popup
          aria-label="Search"
          className="fixed inset-x-0 top-(--header-bar-h) z-(--z-overlay) max-h-[calc(100dvh_-_var(--header-bar-h))] overflow-y-auto overscroll-contain bg-paper outline-none transition-[clip-path] duration-(--motion-base) ease-(--ease-standard) [clip-path:inset(0_0_0_0)] data-ending-style:[clip-path:inset(0_0_100%_0)] data-starting-style:[clip-path:inset(0_0_100%_0)] motion-reduce:transition-none"
          finalFocus={restoreSearchFocus}
          id="nav-search-panel"
          role="dialog"
        >
          <Dialog.Title className="sr-only">Search</Dialog.Title>
          <Container className="max-w-[1440px] pt-2 pb-10 desktop:pt-3 desktop:pb-20">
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
