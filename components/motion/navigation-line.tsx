"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const SETTLE_TIMEOUT_MS = 10_000;

function isPageNavigation(event: MouseEvent) {
  if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
    return false;
  }
  const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
  if (!(anchor instanceof HTMLAnchorElement) || anchor.hasAttribute("download")) return false;
  if (anchor.target && anchor.target !== "_self") return false;
  try {
    const destination = new URL(anchor.href);
    return (
      destination.origin === window.location.origin &&
      destination.pathname !== window.location.pathname
    );
  } catch {
    return false;
  }
}

// A delayed start keeps prefetched navigations, which commit at once, from flashing the line.
export function NavigationLine() {
  const pathname = usePathname();
  const [startedOn, setStartedOn] = useState<string | null>(null);
  const [lastPathname, setLastPathname] = useState(pathname);
  if (lastPathname !== pathname) {
    setLastPathname(pathname);
    setStartedOn(null);
  }
  const loading = startedOn !== null && startedOn === pathname;

  useEffect(() => {
    const start = (event: MouseEvent) => {
      if (isPageNavigation(event)) setStartedOn(window.location.pathname);
    };
    document.addEventListener("click", start, { capture: true });
    return () => document.removeEventListener("click", start, { capture: true });
  }, []);

  useEffect(() => {
    if (!loading) return;
    const timer = window.setTimeout(() => setStartedOn(null), SETTLE_TIMEOUT_MS);
    return () => window.clearTimeout(timer);
  }, [loading]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-(--z-toast) h-px origin-left bg-ink opacity-0 transition-opacity duration-(--motion-base) ease-(--ease-standard) data-[state=loading]:animate-[navigation-line_8s_var(--ease-standard)_150ms_both] data-[state=loading]:opacity-100 data-[state=loading]:transition-none"
      data-state={loading ? "loading" : "idle"}
    />
  );
}
