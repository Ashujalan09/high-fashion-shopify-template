"use client";

import { useEffect } from "react";

const POSITION_KEY = "collection-scroll-position";
const RESTORE_KEY = "collection-scroll-restore";

function currentPath() {
  return `${window.location.pathname}${window.location.search}`;
}

function readPosition() {
  try {
    return JSON.parse(sessionStorage.getItem(POSITION_KEY) ?? "null") as {
      path: string;
      y: number;
    } | null;
  } catch {
    return null;
  }
}

// The App Router does not restore scroll for the rewritten filtered collection route, so remember the grid position here and replay it once on return.
export function CollectionScrollMemory() {
  useEffect(() => {
    const path = currentPath();
    let frame = 0;

    const remember = () => {
      if (currentPath() !== path) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (currentPath() !== path) return;
        sessionStorage.setItem(POSITION_KEY, JSON.stringify({ path, y: window.scrollY }));
      });
    };

    const rememberNavigation = (event: MouseEvent) => {
      const target =
        event.target instanceof Element ? event.target.closest("a[href^='/products/']") : null;
      if (!target || currentPath() !== path) return;
      sessionStorage.setItem(POSITION_KEY, JSON.stringify({ path, y: window.scrollY }));
    };

    const restore = () => {
      if (sessionStorage.getItem(RESTORE_KEY) !== path) return;
      const saved = readPosition();
      if (saved?.path !== path) return;
      sessionStorage.removeItem(RESTORE_KEY);
      const deadline = performance.now() + 2000;
      const replay = () => {
        if (document.documentElement.scrollHeight >= saved.y + window.innerHeight) {
          window.scrollTo(0, saved.y);
        } else if (performance.now() < deadline) {
          requestAnimationFrame(replay);
        }
      };
      requestAnimationFrame(replay);
    };

    window.addEventListener("scroll", remember, { passive: true });
    document.addEventListener("click", rememberNavigation, true);
    window.addEventListener("popstate", restore);
    restore();

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", remember);
      document.removeEventListener("click", rememberNavigation, true);
      window.removeEventListener("popstate", restore);
    };
  }, []);

  return null;
}

export function requestCollectionScrollRestore() {
  const saved = readPosition();
  if (!saved) return false;
  sessionStorage.setItem(RESTORE_KEY, saved.path);
  return true;
}
