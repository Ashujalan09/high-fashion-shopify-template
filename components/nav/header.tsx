"use client";

import { cn } from "cn";
import { type ReactNode, useEffect, useState } from "react";

import { Wordmark } from "@/components/brand/wordmark";

import { MobileMenu } from "./mobile-menu";
import { SearchPanel } from "./search-panel";
import { SearchTrigger } from "./search-trigger";

interface HeaderProps {
  actions: ReactNode;
  desktopNav: ReactNode;
  menuOpen?: boolean;
  mobileActions?: ReactNode;
  onSearchOpenChange: (open: boolean) => void;
  searchEnabled: boolean;
  searchOpen: boolean;
  searchPinned?: boolean;
}

export function Header({
  actions,
  desktopNav,
  menuOpen = false,
  mobileActions,
  onSearchOpenChange,
  searchEnabled,
  searchOpen,
  searchPinned = false,
}: HeaderProps) {
  const [scrolled, setScrolled] = useState(false);
  const solid = scrolled || searchOpen || searchPinned || menuOpen;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 0);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  function openSearch() {
    onSearchOpenChange(true);
  }

  return (
    <header
      className="group/header pointer-events-none sticky top-0 z-(--z-header) h-(--header-bar-h)"
      data-app-header
      data-scrolled={solid}
      data-search-open={searchOpen || undefined}
    >
      <div
        className={cn(
          "pointer-events-auto h-full transition-colors duration-(--motion-fast) ease-(--ease-standard) group-data-[search-open]/header:transition-none",
          solid ? "bg-paper" : "bg-transparent",
        )}
      >
        <div className="flex h-full items-center justify-between gap-3 px-(--gutter) desktop:hidden">
          <Wordmark variant="nav" />
          <div className="flex shrink-0 items-center gap-0">
            {searchEnabled ? (
              <SearchTrigger onOpenChange={onSearchOpenChange} open={searchOpen} variant="icon" />
            ) : null}
            {mobileActions}
            <MobileMenu onSearchOpen={openSearch} />
          </div>
        </div>

        <div className="hidden h-full grid-cols-[1fr_auto_1fr] items-center gap-4 px-(--gutter) desktop:grid">
          <div className="group/navleft flex min-w-0 items-center gap-6">
            {desktopNav}
            {searchEnabled ? (
              <SearchTrigger onOpenChange={onSearchOpenChange} open={searchOpen} variant="text" />
            ) : null}
          </div>

          <Wordmark className="justify-self-center" variant="nav" />

          <div className="flex min-w-0 items-center justify-end gap-6">{actions}</div>
        </div>
      </div>

      {searchEnabled ? <SearchPanel onOpenChange={onSearchOpenChange} open={searchOpen} /> : null}
    </header>
  );
}
