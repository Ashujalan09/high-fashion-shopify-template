"use client";

import { cn } from "cn";
import Image from "next/image";
import { useEffect, useSyncExternalStore } from "react";

import { Morph } from "@/components/motion/morph";

const HANDOFF_TTL_MS = 5_000;
const DESKTOP_MEDIA = "(min-width: 1100px)";

interface Handoff {
  at: number;
  imageUrl: string;
  name: string;
}

let handoff: Handoff | null = null;

function readHandoff() {
  return handoff && performance.now() - handoff.at < HANDOFF_TTL_MS ? handoff : null;
}

// Nothing re-renders on a new handoff: the skeleton reads it once, in the navigation commit that mounts it.
function subscribe() {
  return () => undefined;
}

// Records the card a shopper opened, so the product skeleton can show that photo under the same morph name.
export function MorphHandoffListener() {
  useEffect(() => {
    const record = (event: MouseEvent) => {
      // A modified click opens another tab or window, so this page keeps its current skeleton.
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
      const name = anchor instanceof HTMLElement ? anchor.dataset.morphName : undefined;
      const image = name ? anchor?.querySelector("img") : null;
      const imageUrl = image?.currentSrc || image?.src;
      handoff = name && imageUrl ? { at: performance.now(), imageUrl, name } : null;
    };
    const clear = () => {
      handoff = null;
    };
    document.addEventListener("click", record, { capture: true });
    window.addEventListener("popstate", clear);
    return () => {
      document.removeEventListener("click", record, { capture: true });
      window.removeEventListener("popstate", clear);
    };
  }, []);
  return null;
}

interface MorphHandoffSlotProps {
  className?: string;
  layout: "desktop" | "mobile";
}

// Hydration reads no handoff, so a full page load renders the plain placeholder.
export function MorphHandoffSlot({ className, layout }: MorphHandoffSlotProps) {
  const current = useSyncExternalStore(subscribe, readHandoff, () => null);
  const shown =
    current && window.matchMedia(DESKTOP_MEDIA).matches === (layout === "desktop") ? current : null;

  return (
    <Morph name={shown ? shown.name : undefined}>
      <div className={cn("relative aspect-[2/3] w-full overflow-hidden bg-surface", className)}>
        {shown ? (
          <Image
            alt=""
            className="object-cover"
            fill
            sizes={layout === "desktop" ? "800px" : "100vw"}
            src={shown.imageUrl}
            unoptimized
          />
        ) : null}
      </div>
    </Morph>
  );
}
