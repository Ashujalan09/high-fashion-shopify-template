"use client";

import { cn } from "cn";
import Image, { getImageProps } from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { preload } from "react-dom";

import { AutoPlayVideo } from "@/components/ui/auto-play-video";
import { ImagePlaceholder } from "@/components/ui/image-placeholder";
import type { Image as ImageType, MediaItem } from "@/lib/media/types";

import { Lightbox, LightboxTrigger } from "./lightbox";

type MediaSlot = MediaItem | { type: "placeholder" };

function mediaKey(item: MediaSlot) {
  if (item.type === "image") return item.image.url;
  if (item.type === "video") return item.video.url;
  return "placeholder";
}

// `preload` alone does not set high fetch priority; other images stay lazy so the hidden carousel or grid never downloads.
const LCP_IMAGE_PROPS = { fetchPriority: "high", loading: "eager" } as const;

const LAZY_IMAGE_PROPS = { decoding: "async", fetchPriority: "low", loading: "lazy" } as const;

// Tailwind `lg`, where the stacked gallery replaces the carousel.
const DESKTOP_MEDIA = "(min-width: 1100px)";
const MOBILE_MEDIA = "(max-width: 1099.98px)";
// Design I draws a 800x1432 hero over two 2-up rows; the rest stay available in the mobile carousel.
const DESKTOP_GRID_LIMIT = 5;

const HERO_IMAGE_SIZES = "(min-width: 1100px) 800px, 100vw";
const SLIDE_IMAGE_SIZES = "100vw";
const TILE_IMAGE_SIZES = "(min-width: 1100px) 400px, 100vw";

// Both layouts are in the HTML, so a preload is matched by srcset: each one carries the sizes and the
// viewport of the layout that shows it, or the hidden layout's rendition wins and doubles the download.
function preloadMediaImage(image: ImageType, sizes: string, media: string) {
  const { props } = getImageProps({ src: image.url, alt: "", fill: true, sizes });
  preload(props.src, {
    as: "image",
    imageSrcSet: props.srcSet,
    imageSizes: props.sizes,
    media,
  });
}

// The next gallery image is often the first swipe; warm the optimizer after the LCP image settles.
function prefetchMediaImage(image: ImageType, sizes: string) {
  const { props } = getImageProps({ src: image.url, alt: "", fill: true, sizes });
  const imageElement = new window.Image();
  imageElement.decoding = "async";
  imageElement.setAttribute("fetchpriority", "low");
  if (props.srcSet) imageElement.srcset = props.srcSet;
  if (props.sizes) imageElement.sizes = props.sizes;
  imageElement.src = props.src;
}

function canPrefetchMedia() {
  const connection = (
    navigator as Navigator & {
      connection?: { effectiveType?: string; saveData?: boolean };
    }
  ).connection;
  return !connection?.saveData && !/(^|-)2g$/.test(connection?.effectiveType ?? "");
}

type NearCallback = () => void;

const nearObservers = new Map<
  string,
  { callbacks: Map<Element, NearCallback>; observer: IntersectionObserver }
>();

// One observer per root margin, shared by every photograph in the gallery.
function observeNear(node: Element, rootMargin: string, onNear: NearCallback) {
  let shared = nearObservers.get(rootMargin);
  if (!shared) {
    const callbacks = new Map<Element, NearCallback>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const callback = callbacks.get(entry.target);
          if (!callback) continue;
          callbacks.delete(entry.target);
          observer.unobserve(entry.target);
          callback();
        }
      },
      { rootMargin },
    );
    shared = { callbacks, observer };
    nearObservers.set(rootMargin, shared);
  }
  shared.callbacks.set(node, onNear);
  shared.observer.observe(node);
  return () => {
    shared.callbacks.delete(node);
    shared.observer.unobserve(node);
  };
}

function useNearViewport(enabled: boolean, rootMargin = "300px 0px") {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(enabled);

  useEffect(() => {
    const node = ref.current;
    if (enabled || near || !node) return;
    return observeNear(node, rootMargin, () => setNear(true));
  }, [enabled, near, rootMargin]);

  return [ref, enabled || near] as const;
}

function MediaImage({
  item,
  title,
  idx,
  priority,
  sizes,
  className,
}: {
  item: Extract<MediaItem, { image: ImageType; type: "image" }>;
  title: string;
  idx: number;
  priority: boolean;
  sizes: string;
  className?: string;
}) {
  return (
    <Image
      src={item.image.url}
      alt={item.image.altText || `${title} image ${idx + 1}`}
      height={item.image.height}
      width={item.image.width}
      className={cn("absolute inset-0 size-full object-cover", className)}
      sizes={sizes}
      {...(priority ? LCP_IMAGE_PROPS : LAZY_IMAGE_PROPS)}
      draggable={false}
    />
  );
}

function MediaVideo({
  item,
  priority,
  className,
}: {
  item: Extract<MediaItem, { type: "video" }>;
  priority: boolean;
  className?: string;
}) {
  return (
    <AutoPlayVideo
      src={item.video.url}
      previewImage={
        item.video.previewImage
          ? {
              src: item.video.previewImage.url,
              alt: item.video.previewImage.altText || "",
            }
          : null
      }
      previewImageFetchPriority={priority ? "high" : "auto"}
      previewImageLoading={priority ? "eager" : "lazy"}
      className={cn("h-full w-full scale-[1.04] object-cover", className)}
    />
  );
}

function Carousel({ mediaItems, title }: { mediaItems: MediaSlot[]; title: string }) {
  const first = mediaItems[0];
  if (first?.type === "image") preloadMediaImage(first.image, SLIDE_IMAGE_SIZES, MOBILE_MEDIA);

  return (
    <div
      aria-label={`${title} images`}
      className="focus-ring relative flex w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain scrollbar-hide"
      role="region"
      style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      tabIndex={0}
    >
      {mediaItems.map((item, idx) => (
        <CarouselSlide
          key={`${mediaKey(item)}-${idx}`}
          item={item}
          title={title}
          idx={idx}
          priority={idx === 0}
          sizes={idx === 0 ? HERO_IMAGE_SIZES : TILE_IMAGE_SIZES}
        />
      ))}
    </div>
  );
}

function GridItem({
  item,
  title,
  idx,
  priority,
  className,
}: {
  item: MediaSlot;
  title: string;
  idx: number;
  priority: boolean;
  className?: string;
}) {
  const [ref, near] = useNearViewport(priority);
  return (
    <div ref={ref} className={cn("relative w-full overflow-hidden", className)}>
      {!near ? (
        <div className="size-full bg-surface" />
      ) : item.type === "video" ? (
        <MediaVideo item={item} priority={priority} />
      ) : item.type === "placeholder" ? (
        <ImagePlaceholder className="size-full" />
      ) : (
        <LightboxTrigger image={item.image}>
          <MediaImage
            item={item}
            title={title}
            idx={idx}
            priority={priority}
            sizes={TILE_IMAGE_SIZES}
          />
        </LightboxTrigger>
      )}
    </div>
  );
}

function CarouselSlide({
  item,
  title,
  idx,
  priority,
  sizes,
}: {
  item: MediaSlot;
  title: string;
  idx: number;
  priority: boolean;
  sizes: string;
}) {
  const [ref, near] = useNearViewport(priority);
  return (
    <div
      ref={ref}
      className="relative shrink-0 w-full snap-start snap-always overflow-hidden aspect-[2/3]"
    >
      {!near ? (
        <div className="size-full bg-surface" />
      ) : item.type === "video" ? (
        <MediaVideo item={item} priority={priority} />
      ) : item.type === "placeholder" ? (
        <ImagePlaceholder className="size-full" />
      ) : (
        <MediaImage item={item} title={title} idx={idx} priority={priority} sizes={sizes} />
      )}
    </div>
  );
}

function Grid({ mediaItems, title }: { mediaItems: MediaSlot[]; title: string }) {
  const visible = mediaItems.slice(0, DESKTOP_GRID_LIMIT);
  const [hero, ...tiles] = visible;
  if (hero?.type === "image") preloadMediaImage(hero.image, HERO_IMAGE_SIZES, DESKTOP_MEDIA);
  return (
    <Lightbox label={title}>
      <div className="grid grid-cols-2 gap-0">
        <div className="relative col-span-2 aspect-[800/1432] overflow-hidden">
          {hero ? (
            hero.type === "video" ? (
              <MediaVideo item={hero} priority />
            ) : hero.type === "placeholder" ? (
              <ImagePlaceholder className="size-full" />
            ) : (
              <LightboxTrigger image={hero.image}>
                <MediaImage item={hero} title={title} idx={0} priority sizes={HERO_IMAGE_SIZES} />
              </LightboxTrigger>
            )
          ) : null}
        </div>
        {tiles.map((item, idx) => (
          <GridItem
            className="aspect-[3/4]"
            item={item}
            title={title}
            idx={idx + 1}
            key={`${mediaKey(item)}-${idx}`}
            priority={false}
          />
        ))}
      </div>
    </Lightbox>
  );
}

export function ProductMedia({
  colorImage,
  media,
  title,
  className,
}: {
  colorImage?: ImageType | null;
  media: MediaItem[];
  title: string;
  className?: string;
}) {
  const hasColorSlot = !!colorImage;
  const isEmpty = media.length === 0 && !hasColorSlot;
  const mediaItems = useMemo<MediaSlot[]>(() => {
    if (isEmpty) return [{ type: "placeholder" }];
    return colorImage ? [{ type: "image", image: colorImage }, ...media] : media;
  }, [colorImage, isEmpty, media]);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    const images = mediaItems.filter(
      (item): item is Extract<MediaItem, { type: "image" }> => item.type === "image",
    );
    // With a colour slot the first media item is the image after the LCP; without one, the LCP is mediaItems[0].
    const next = hasColorSlot ? images[1] : mediaItems[0]?.type === "image" ? images[1] : images[0];
    if (!root || !next || !canPrefetchMedia()) return;

    let cancelled = false;
    let timeoutHandle: number | undefined;
    const prefetch = () => {
      if (!cancelled && document.visibilityState === "visible") {
        prefetchMediaImage(
          next.image,
          window.matchMedia(DESKTOP_MEDIA).matches ? TILE_IMAGE_SIZES : SLIDE_IMAGE_SIZES,
        );
      }
    };
    const schedule = () => {
      if (cancelled) return;
      timeoutHandle = window.setTimeout(prefetch, 250);
    };
    const first = root.querySelector<HTMLImageElement>('img[fetchpriority="high"]');
    const afterFirst = () => {
      if (cancelled) return;
      if (first?.decode) {
        first
          .decode()
          .catch(() => undefined)
          .finally(schedule);
      } else {
        schedule();
      }
    };

    if (!first) {
      schedule();
    } else if (first.complete) {
      afterFirst();
    } else {
      first.addEventListener("load", afterFirst, { once: true });
    }

    return () => {
      cancelled = true;
      first?.removeEventListener("load", afterFirst);
      if (timeoutHandle !== undefined) window.clearTimeout(timeoutHandle);
    };
  }, [hasColorSlot, mediaItems]);

  return (
    <div className={className} ref={rootRef} data-slot="product-gallery">
      <div className="desktop:hidden">
        <Carousel key={mediaItems.map(mediaKey).join(",")} mediaItems={mediaItems} title={title} />
      </div>
      <div className="hidden desktop:block desktop:pt-[calc(75px-var(--header-bar-h))]">
        <Grid mediaItems={mediaItems} title={title} />
      </div>
    </div>
  );
}
