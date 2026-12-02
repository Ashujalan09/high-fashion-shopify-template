"use client";

import { Dialog } from "@base-ui/react/dialog";
import { cn } from "cn";
import { X } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

import { Link } from "@/components/ui/link";
import { MAIN_NAV } from "@/lib/nav";

import { NAV_ITEM_CLASS, NAV_PANEL_ITEM_CLASS, NAV_PANEL_LINK_CLASS, navLabel } from "./nav-chip";

// Built from menu-woman (2022:2660) and menu-man (1:309).
const UTILITY_LINKS = [
  { href: "/account", label: "My Account" },
  { href: "/policies/shipping-policy", label: "Delivery" },
  { href: "/policies/refund-policy", label: "Returns" },
  { href: "/pages/contact-us", label: "Contact Us" },
];

const PANEL_LINK_CLASS = "type-h4 focus-ring flex transition-colors hover:text-ink-muted";
const HOVER_CLOSE_DELAY_MS = 180;
const HOVER_WARM_DELAY_MS = 60;
const IDLE_WARM_DELAY_MS = 1200;

const TILE_IMAGE_PROPS = {
  alt: "",
  className: "object-cover",
  fill: true,
  sizes: "355px",
} as const;

// A save-data or 2G connection must not spend a menu's worth of bytes on a pointer passing by.
function canWarmPanel() {
  const connection = (
    navigator as Navigator & { connection?: { effectiveType?: string; saveData?: boolean } }
  ).connection;
  return !connection?.saveData && !/(^|-)2g$/.test(connection?.effectiveType ?? "");
}

interface DesktopNavProps {
  activeIndex: number;
  onActiveIndexChange: (index: number) => void;
  onOpenChange: (open: boolean) => void;
  onPanelPointerEnter: () => void;
  onPanelPointerLeave: () => void;
  onSearchOpen: () => void;
  onTriggerPointerDown: () => void;
  onTriggerPointerEnter: (index: number) => void;
  onTriggerPointerLeave: () => void;
  open: boolean;
}

export function DesktopNav({
  activeIndex,
  onActiveIndexChange,
  onOpenChange,
  onPanelPointerEnter,
  onPanelPointerLeave,
  onSearchOpen,
  onTriggerPointerDown,
  onTriggerPointerEnter,
  onTriggerPointerLeave,
  open,
}: DesktopNavProps) {
  const item = MAIN_NAV[activeIndex];
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [underline, setUnderline] = useState({ left: 0, width: 0 });
  const panelRef = useRef<HTMLDivElement>(null);
  const triggerRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const brandRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const brandBarRef = useRef<HTMLDivElement>(null);
  const hoverCloseTimer = useRef<number | undefined>(undefined);
  const warmTimer = useRef<number | undefined>(undefined);
  const [warmedSections, setWarmedSections] = useState<number[]>([]);
  const restoreFocusRef = useRef(false);
  const dimmedIndex = hoveredIndex ?? focusedIndex ?? (open ? activeIndex : null);

  const clearHoverClose = useCallback(() => {
    if (hoverCloseTimer.current === undefined) return;
    window.clearTimeout(hoverCloseTimer.current);
    hoverCloseTimer.current = undefined;
  }, []);

  const scheduleHoverClose = useCallback(() => {
    clearHoverClose();
    hoverCloseTimer.current = window.setTimeout(() => {
      hoverCloseTimer.current = undefined;
      onOpenChange(false);
    }, HOVER_CLOSE_DELAY_MS);
  }, [clearHoverClose, onOpenChange]);

  // Settling on a section warms its tiles before the panel is asked to open; a mouse sweeping past does not.
  const warmSection = useCallback((index: number) => {
    if (warmTimer.current !== undefined) window.clearTimeout(warmTimer.current);
    if (!canWarmPanel()) return;
    warmTimer.current = window.setTimeout(() => {
      warmTimer.current = undefined;
      setWarmedSections((current) => (current.includes(index) ? current : [...current, index]));
    }, HOVER_WARM_DELAY_MS);
  }, []);

  const cancelWarm = useCallback(() => {
    if (warmTimer.current === undefined) return;
    window.clearTimeout(warmTimer.current);
    warmTimer.current = undefined;
  }, []);

  useEffect(() => {
    return () => {
      if (hoverCloseTimer.current !== undefined) window.clearTimeout(hoverCloseTimer.current);
      if (warmTimer.current !== undefined) window.clearTimeout(warmTimer.current);
    };
  }, []);

  // The panel images are the only thing a hover has to wait for, so they arrive while the page sits idle.
  // A phone never renders this nav, a slow or metered connection keeps the bytes, and the first paint and
  // interaction are already done before the callback runs.
  useEffect(() => {
    if (!window.matchMedia("(min-width: 1100px)").matches) return;
    if (!canWarmPanel()) return;

    let cancelled = false;
    let idleHandle: number | undefined;
    let timeoutHandle: number | undefined;

    const warmAll = () => {
      if (cancelled) return;
      setWarmedSections(MAIN_NAV.map((_, index) => index));
    };

    const schedule = () => {
      if (cancelled) return;
      if (typeof window.requestIdleCallback === "function") {
        idleHandle = window.requestIdleCallback(warmAll, { timeout: 2500 });
      } else {
        timeoutHandle = window.setTimeout(warmAll, 1200);
      }
    };

    // Give the first paint, the hero and any hydration work a window of their own before the menu's bytes.
    const startAfterLoad = () => {
      timeoutHandle = window.setTimeout(schedule, IDLE_WARM_DELAY_MS);
    };

    if (document.readyState === "complete") startAfterLoad();
    else window.addEventListener("load", startAfterLoad, { once: true });

    return () => {
      cancelled = true;
      window.removeEventListener("load", startAfterLoad);
      if (idleHandle !== undefined) window.cancelIdleCallback(idleHandle);
      if (timeoutHandle !== undefined) window.clearTimeout(timeoutHandle);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") restoreFocusRef.current = true;
    };
    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const measure = () => {
      const bar = brandBarRef.current;
      const brand = brandRefs.current[activeIndex];
      if (!bar || !brand) return;
      const barRect = bar.getBoundingClientRect();
      const brandRect = brand.getBoundingClientRect();
      setUnderline({ left: brandRect.left - barRect.left, width: brandRect.width });
    };
    measure();
    let cancelled = false;
    void document.fonts.ready.then(() => {
      if (!cancelled) measure();
    });
    window.addEventListener("resize", measure);
    return () => {
      cancelled = true;
      window.removeEventListener("resize", measure);
    };
  }, [activeIndex, open]);

  return (
    <Dialog.Root
      onOpenChange={onOpenChange}
      onOpenChangeComplete={(nextOpen) => {
        if (nextOpen || !restoreFocusRef.current) return;
        restoreFocusRef.current = false;
        triggerRefs.current[activeIndex]?.focus();
      }}
      open={open}
    >
      <nav aria-label="Menu" className="hidden desktop:block">
        <ul
          className="flex items-center gap-6"
          onBlur={(event) => {
            const next = event.relatedTarget;
            if (!(next instanceof Node) || !event.currentTarget.contains(next)) {
              setFocusedIndex(null);
            }
          }}
          role="list"
        >
          {MAIN_NAV.map((entry, index) => (
            <li key={entry.label}>
              <Link
                aria-controls="nav-panel"
                aria-expanded={open && activeIndex === index}
                className={cn(NAV_ITEM_CLASS, "data-[dimmed=true]:text-ink-muted")}
                data-active={activeIndex === index}
                data-dimmed={dimmedIndex !== null && dimmedIndex !== index ? true : undefined}
                href={entry.href}
                onBlur={() => setFocusedIndex(null)}
                onClick={() => {
                  clearHoverClose();
                  onOpenChange(false);
                }}
                onFocus={() => setFocusedIndex(index)}
                onPointerDown={() => {
                  clearHoverClose();
                  onTriggerPointerDown();
                }}
                onPointerEnter={(event) => {
                  clearHoverClose();
                  setHoveredIndex(index);
                  if (event.pointerType !== "mouse") return;
                  onTriggerPointerEnter(index);
                  warmSection(index);
                }}
                onPointerLeave={(event) => {
                  setHoveredIndex(null);
                  if (event.pointerType !== "mouse") return;
                  cancelWarm();
                  onTriggerPointerLeave();
                  scheduleHoverClose();
                }}
                ref={(element) => {
                  triggerRefs.current[index] = element;
                }}
              >
                {navLabel(entry.label)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {open
        ? null
        : warmedSections.flatMap((index) =>
            (MAIN_NAV[index].tiles ?? []).map((tile) => (
              <div
                aria-hidden="true"
                className="pointer-events-none fixed top-0 left-0 h-px w-px overflow-hidden opacity-0"
                key={`${index}-${tile.href}`}
              >
                <div className="relative h-px w-px">
                  <Image
                    {...TILE_IMAGE_PROPS}
                    fetchPriority="low"
                    loading="eager"
                    src={tile.image}
                  />
                </div>
              </div>
            )),
          )}

      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-(--z-overlay) bg-black/20 transition-opacity duration-(--motion-base) ease-(--ease-standard) motion-reduce:transition-none data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup
          aria-label={`${navLabel(item.label)} menu`}
          className="group/navpanel fixed inset-y-0 left-0 z-(--z-overlay) hidden h-dvh w-[709px] max-w-full flex-col outline-none transition-[clip-path] duration-(--motion-long) ease-(--ease-standard) [clip-path:inset(0_0_0_0)] data-ending-style:[clip-path:inset(0_100%_0_0)] motion-reduce:transition-none desktop:flex"
          id="nav-panel"
          initialFocus={panelRef}
          onPointerEnter={(event) => {
            if (event.pointerType !== "mouse") return;
            clearHoverClose();
            onPanelPointerEnter();
          }}
          onPointerLeave={(event) => {
            if (event.pointerType === "mouse") onPanelPointerLeave();
          }}
          ref={panelRef}
          tabIndex={-1}
        >
          <div className="flex h-full min-h-0 flex-col bg-paper transition-[clip-path] duration-(--motion-long) ease-(--ease-standard) motion-reduce:transition-none [clip-path:inset(0_0_0_0)] group-data-ending-style/navpanel:[clip-path:inset(0_100%_0_0)] group-data-starting-style/navpanel:[clip-path:inset(0_100%_0_0)]">
            <div className="flex h-[74px] shrink-0 items-center justify-between px-6">
              <div className="relative flex items-center gap-6" ref={brandBarRef}>
                {MAIN_NAV.map((entry, index) => (
                  <Link
                    aria-pressed={index === activeIndex}
                    className={`${NAV_PANEL_ITEM_CLASS} data-[active=true]:text-ink`}
                    data-active={index === activeIndex}
                    href={entry.href}
                    key={entry.label}
                    onFocus={() => onActiveIndexChange(index)}
                    onClick={() => onOpenChange(false)}
                    onPointerEnter={(event) => {
                      if (event.pointerType === "mouse") onActiveIndexChange(index);
                    }}
                    ref={(element) => {
                      brandRefs.current[index] = element;
                    }}
                  >
                    {navLabel(entry.label)}
                  </Link>
                ))}
                <button
                  className={NAV_PANEL_LINK_CLASS}
                  onClick={() => {
                    onOpenChange(false);
                    onSearchOpen();
                  }}
                  type="button"
                >
                  Search
                </button>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-2 left-0 h-px w-px bg-ink transition-transform duration-(--motion-underline) ease-(--ease-standard) motion-reduce:transition-none"
                  style={{
                    transform: `translateX(${underline.left}px) scaleX(${underline.width})`,
                    transformOrigin: "left",
                  }}
                />
              </div>
              <button
                aria-label="Close menu"
                className="focus-ring flex size-9 items-center justify-center"
                onClick={() => onOpenChange(false)}
                type="button"
              >
                <X className="size-4" strokeWidth={1.25} />
              </button>
            </div>

            <div className="grid min-h-0 flex-1 grid-cols-2">
              <div className="flex min-h-0 flex-col">
                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6">
                  <ul className="grid gap-4" role="list">
                    {item.columns?.[0]?.links.map((link) => (
                      <li key={link.label}>
                        <Link
                          className={`${PANEL_LINK_CLASS} text-ink`}
                          href={link.href}
                          onClick={() => onOpenChange(false)}
                        >
                          {link.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                <ul className="grid shrink-0 gap-3 px-6 py-6" role="list">
                  {UTILITY_LINKS.map((link) => (
                    <li key={link.label}>
                      <Link
                        className={`${PANEL_LINK_CLASS} text-ink-muted`}
                        href={link.href}
                        onClick={() => onOpenChange(false)}
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="min-h-0 overflow-y-auto overscroll-contain">
                {item.tiles?.map((tile) => (
                  <Link
                    className="relative block aspect-[354/442] shrink-0 overflow-hidden bg-surface"
                    href={tile.href}
                    key={`${tile.href}-${tile.label}`}
                    onClick={() => onOpenChange(false)}
                  >
                    <Image {...TILE_IMAGE_PROPS} loading="eager" src={tile.image} />
                    <span className="type-nav absolute bottom-6 left-6 text-inverse uppercase">
                      {tile.label}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
