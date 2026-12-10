"use client";

import { cn } from "cn";
import { type ReactNode, useEffect, useRef, useState } from "react";

import { Wordmark } from "@/components/brand/wordmark";

import { MobileMenu } from "./mobile-menu";
import { SearchPanel } from "./search-panel";
import { SearchTrigger } from "./search-trigger";

const SCROLL_DELTA_THRESHOLD = 4;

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
  const [hidden, setHidden] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const lastScrollY = useRef(0);

  const overlayOpen = searchOpen || searchPinned || menuOpen || mobileMenuOpen;
  const solid = scrolled || overlayOpen;
  const isHidden = hidden && scrolled && !overlayOpen;

  useEffect(() => {
    lastScrollY.current = Math.max(0, window.scrollY);
    const onScroll = () => {
      const currentY = Math.max(0, window.scrollY);
      setScrolled(currentY > 0);
      if (currentY <= 0) {
        setHidden(false);
        lastScrollY.current = 0;
        return;
      }
      // Hiding a header that holds focus would move the focused control off-screen.
      if (headerRef.current?.contains(document.activeElement)) {
        setHidden(false);
        lastScrollY.current = currentY;
        return;
      }
      const delta = currentY - lastScrollY.current;
      if (Math.abs(delta) >= SCROLL_DELTA_THRESHOLD) {
        setHidden(delta > 0);
        lastScrollY.current = currentY;
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--header-offset", isHidden ? "0px" : "var(--header-bar-h)");
    root.toggleAttribute("data-header-hidden", isHidden);
    return () => {
      root.style.removeProperty("--header-offset");
      root.removeAttribute("data-header-hidden");
    };
  }, [isHidden]);

  function openSearch() {
    onSearchOpenChange(true);
  }

  return (
    <header
      className={cn(
        "group/header pointer-events-none sticky top-0 z-(--z-header) h-(--header-bar-h) transition-transform duration-(--motion-base) ease-(--ease-standard) motion-reduce:transition-none",
        (searchOpen || mobileMenuOpen) && "transition-none",
        isHidden && "-translate-y-full",
      )}
      data-app-header
      ref={headerRef}
      data-hidden={isHidden || undefined}
      data-scrolled={solid}
      data-search-open={searchOpen || undefined}
      onFocusCapture={() => setHidden(false)}
    >
      <div
        className={cn(
          "h-full transition-colors duration-(--motion-fast) ease-(--ease-standard) group-data-[search-open]/header:transition-none",
          isHidden ? "pointer-events-none" : "pointer-events-auto",
          // Only a page that sits its hero under the header opts into the clear bar; scroll state lags a frame behind paint.
          solid ? "bg-paper" : "bg-paper in-[body:has([data-header-overlay])]:bg-transparent",
        )}
      >
        <div className="flex h-full items-center justify-between gap-3 px-(--gutter) desktop:hidden">
          <Wordmark variant="nav" />
          <div className="flex shrink-0 items-center gap-0">
            {searchEnabled ? <SearchTrigger open={searchOpen} variant="icon" /> : null}
            {mobileActions}
            <MobileMenu onOpenChange={setMobileMenuOpen} onSearchOpen={openSearch} />
          </div>
        </div>

        <div className="hidden h-full grid-cols-[1fr_auto_1fr] items-center gap-4 px-(--gutter) desktop:grid">
          <div className="group/navleft flex min-w-0 items-center gap-6">
            {desktopNav}
            {searchEnabled ? <SearchTrigger open={searchOpen} variant="text" /> : null}
          </div>

          <Wordmark className="justify-self-center" variant="nav" />

          <div className="flex min-w-0 items-center justify-end gap-6">{actions}</div>
        </div>
      </div>

      {searchEnabled ? <SearchPanel onOpenChange={onSearchOpenChange} open={searchOpen} /> : null}
    </header>
  );
}
