"use client";

import { cn } from "cn";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

import { useCardViewValue } from "@/components/collections/card-view-provider";
import { Morph } from "@/components/motion/morph";
import { useSelectedColor } from "@/components/product-card/color-switch";
import { ImagePlaceholder } from "@/components/ui/image-placeholder";
import { Link } from "@/components/ui/link";
import type { CardView } from "@/lib/collections/types";
import { type EdgeTones, readEdgeTones } from "@/lib/media/tone/client";
import type { Image as StorefrontImage } from "@/lib/media/types";

export interface BrowseProductSize {
  available: boolean;
  href: string;
  name: string;
}

export interface BrowseColorMedia {
  featuredImage: StorefrontImage | null;
  ghost: StorefrontImage[];
  href: string;
  hoverImage?: StorefrontImage | null;
  model: StorefrontImage[];
  sizes: BrowseProductSize[];
}

interface BrowseProductMediaProps {
  colorMedia?: Record<string, BrowseColorMedia>;
  featuredImage: StorefrontImage | null;
  hoverImage?: StorefrontImage | null;
  href: string;
  images?: StorefrontImage[];
  imageSizes: string;
  loading: "eager" | "lazy";
  morphName?: string;
  priority?: boolean;
  sizes: BrowseProductSize[];
  title: string;
}

const SWIPE_AXIS_THRESHOLD = 10;
const SWIPE_STEP_THRESHOLD = 32;
const CLICK_SUPPRESSION_MS = 500;
const SIZE_STRIP_INSET = 44;
const DEFAULT_TONES: EdgeTones = { left: "light", right: "light" };

let coarsePointer: boolean | undefined;

// Touch screens show the arrows without a hover, so they sample as the media loads instead of on intent.
function isCoarsePointer() {
  coarsePointer ??= window.matchMedia("(pointer: coarse)").matches;
  return coarsePointer;
}

function imageClassName(view: CardView) {
  return cn("object-cover", view === "item" ? "scale-125" : undefined);
}

const ARROW_CLASS =
  "focus-ring pointer-events-auto flex size-10 cursor-pointer items-center justify-center bg-transparent opacity-0 transition-[opacity,background-color] duration-(--motion-base) ease-(--ease-standard) focus-visible:bg-paper focus-visible:text-ink focus-visible:opacity-100 group-has-[:focus-visible]/media:opacity-100 group-hover/card:opacity-100 max-tablet:pointer-coarse:pointer-events-none tablet:pointer-coarse:opacity-100 desktop:size-11 motion-reduce:transition-none";

const SIZE_CLASS =
  "type-label pointer-events-auto inline-flex min-h-9 min-w-9 flex-1 items-center justify-center px-2 transition-colors duration-(--motion-fast) ease-(--ease-standard) motion-reduce:transition-none";

export function BrowseProductMedia({
  colorMedia,
  featuredImage,
  hoverImage,
  href,
  images,
  imageSizes,
  loading,
  morphName,
  priority,
  sizes,
  title,
}: BrowseProductMediaProps) {
  const view = useCardViewValue();
  const selectedColor = useSelectedColor();
  const color = selectedColor ? colorMedia?.[selectedColor] : undefined;
  // A colour card shows only its own photos for the current view; the product's other colours never appear.
  const colorPhotos = color ? (view === "item" ? color.ghost : color.model) : undefined;
  // Untagged colours keep the product's second photo so the hover peek still has an image.
  const colorGallery =
    color && colorPhotos
      ? colorPhotos.length > 0
        ? colorPhotos
        : [color.featuredImage, color.hoverImage].filter(
            (image): image is StorefrontImage => image !== null && image !== undefined,
          )
      : undefined;

  return (
    <BrowseProductMediaGallery
      colorName={selectedColor}
      featuredImage={colorGallery ? (colorGallery[0] ?? null) : featuredImage}
      hoverImage={colorGallery ? null : hoverImage}
      href={color?.href ?? href}
      images={colorGallery ?? images}
      imageSizes={imageSizes}
      loading={loading}
      morphName={morphName}
      priority={priority}
      sizes={color?.sizes ?? sizes}
      title={title}
      view={view}
    />
  );
}

function BrowseProductMediaGallery({
  colorName,
  featuredImage,
  hoverImage,
  href,
  images: propImages,
  imageSizes,
  loading,
  morphName,
  priority,
  sizes,
  title,
  view,
}: BrowseProductMediaProps & { colorName?: string; view: CardView }) {
  const images =
    propImages && propImages.length > 0
      ? propImages
      : [featuredImage, hoverImage].filter(
          (image): image is StorefrontImage => image !== null && image !== undefined,
        );
  const [index, setIndex] = useState(view === "image" && images.length > 1 ? 1 : 0);
  const [slide, setSlide] = useState<{
    direction: 1 | -1;
    fromIndex: number;
    key: number;
  } | null>(null);
  // A view change re-picks its opening photo without remounting the gallery and losing the measured tone.
  const [lastView, setLastView] = useState(view);
  if (lastView !== view) {
    setLastView(view);
    setSlide(null);
    setIndex(view === "image" && images.length > 1 ? 1 : 0);
  }
  // A colour change reopens on that colour's first photo without remounting, so the hover peek stays armed.
  const [lastColor, setLastColor] = useState(colorName);
  if (lastColor !== colorName) {
    setLastColor(colorName);
    setSlide(null);
    setIndex(0);
  }
  const activeIndex = Math.min(index, Math.max(images.length - 1, 0));
  const activeImage = images[activeIndex];
  const outgoingImage =
    slide && slide.fromIndex !== activeIndex ? images[slide.fromIndex] : undefined;
  const hasGallery = images.length > 1;
  const hasSizes = sizes.length > 0;
  const imageRef = useRef<HTMLImageElement | null>(null);
  const gesture = useRef<{
    id: number;
    swiped: boolean;
    travel: number;
    x: number;
    y: number;
  } | null>(null);
  const clicksBlockedUntil = useRef(0);
  const engaged = useRef(false);
  const [tones, setTones] = useState<EdgeTones>(DEFAULT_TONES);
  // The hover photo is requested only after a mouse enters, so grids don't download every second photo.
  const [peekReady, setPeekReady] = useState(false);
  const peekImage = hasGallery ? images[activeIndex === 0 ? 1 : 0] : undefined;

  const step = useCallback(
    (direction: 1 | -1) => {
      if (images.length <= 1) return;
      const next = (activeIndex + direction + images.length) % images.length;
      setSlide((prev) => ({
        direction,
        fromIndex: activeIndex,
        key: (prev?.key ?? 0) + 1,
      }));
      setIndex(next);
    },
    [activeIndex, images.length],
  );

  // The browser cancels the pointer when a gesture turns into a page scroll, so a swipe also completes there.
  const finishGesture = useCallback(
    (distance: number) => {
      gesture.current = null;
      if (Math.abs(distance) < SWIPE_STEP_THRESHOLD) return;
      clicksBlockedUntil.current = performance.now() + CLICK_SUPPRESSION_MS;
      step(distance < 0 ? 1 : -1);
    },
    [step],
  );

  const measureTones = useCallback(() => {
    const image = imageRef.current;
    if (!image || !hasGallery) return;
    const next = readEdgeTones(image, { bottomInset: hasSizes ? SIZE_STRIP_INSET : 0 });
    if (!next) return;
    setTones((current) =>
      current.left === next.left && current.right === next.right ? current : next,
    );
  }, [hasGallery, hasSizes]);

  const sampleOnLoad = useCallback(() => {
    if (engaged.current || isCoarsePointer()) measureTones();
  }, [measureTones]);

  useEffect(() => {
    if (!activeImage) return;
    if (!engaged.current && !isCoarsePointer()) return;
    // The incoming photograph is undecoded on commit, so the ink default holds until its load event measures.
    setTones(DEFAULT_TONES);
    measureTones();
  }, [activeImage, measureTones]);

  return (
    <div
      aria-label={`${title} images`}
      className="group/media absolute inset-0 touch-pan-y select-none"
      onClickCapture={(event) => {
        if (performance.now() < clicksBlockedUntil.current) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
      onPointerCancel={() => {
        const start = gesture.current;
        gesture.current = null;
        if (start?.swiped) finishGesture(start.travel);
      }}
      onPointerDown={(event) => {
        if (!hasGallery || event.pointerType === "mouse") return;
        if (event.target instanceof Element && event.target.closest("button")) return;
        gesture.current = {
          id: event.pointerId,
          swiped: false,
          travel: 0,
          x: event.clientX,
          y: event.clientY,
        };
      }}
      onPointerMove={(event) => {
        const start = gesture.current;
        if (!start || start.id !== event.pointerId) return;
        const horizontal = event.clientX - start.x;
        const vertical = event.clientY - start.y;
        if (
          !start.swiped &&
          Math.abs(horizontal) > SWIPE_AXIS_THRESHOLD &&
          Math.abs(horizontal) > Math.abs(vertical) * 1.5
        ) {
          start.swiped = true;
        }
        if (start.swiped) start.travel = horizontal;
      }}
      onPointerUp={(event) => {
        const start = gesture.current;
        gesture.current = null;
        if (!start?.swiped) return;
        finishGesture(start.travel || event.clientX - start.x);
      }}
      onPointerEnter={(event) => {
        engaged.current = true;
        if (event.pointerType === "mouse") setPeekReady(true);
        measureTones();
      }}
      role="group"
    >
      <Morph name={morphName}>
        <Link
          aria-hidden="true"
          className="focus-none absolute inset-0 block overflow-hidden"
          data-morph-name={morphName}
          href={href}
          tabIndex={-1}
        >
          {activeImage ? (
            // Render only the active image (plus outgoing during a slide) so extra photos load on arrow/swipe intent.
            <>
              {outgoingImage ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute inset-0 block motion-reduce:animate-none",
                    slide?.direction === 1
                      ? "animate-carousel-out-next"
                      : "animate-carousel-out-prev",
                  )}
                  key={`out-${slide?.key}-${outgoingImage.url}`}
                >
                  <Image
                    alt=""
                    className={imageClassName(view)}
                    draggable={false}
                    fill
                    loading="eager"
                    sizes={imageSizes}
                    src={outgoingImage.url}
                  />
                </span>
              ) : null}
              <span
                className={cn(
                  "absolute inset-0 block motion-reduce:animate-none",
                  outgoingImage
                    ? slide?.direction === 1
                      ? "animate-carousel-in-next"
                      : "animate-carousel-in-prev"
                    : undefined,
                )}
                key={activeImage.url}
                onAnimationEnd={outgoingImage ? () => setSlide(null) : undefined}
              >
                <Image
                  alt={activeIndex === 0 ? activeImage.altText || title : ""}
                  className={imageClassName(view)}
                  draggable={false}
                  fill
                  loading={outgoingImage || activeIndex !== 0 ? "eager" : loading}
                  onLoad={sampleOnLoad}
                  fetchPriority={priority && activeIndex === 0 ? "high" : undefined}
                  ref={imageRef}
                  sizes={imageSizes}
                  src={activeImage.url}
                />
              </span>
            </>
          ) : (
            <ImagePlaceholder className="size-full" />
          )}
          {peekReady && peekImage ? (
            // Hover-only layer: the classes below fade and settle it in on a mouse; touch never matches the hover variant.
            <span
              aria-hidden="true"
              className={cn(
                "absolute inset-0 block opacity-0 transition-[opacity,transform] duration-(--motion-long) ease-(--ease-standard) group-hover/media:opacity-100 motion-reduce:transition-none",
                view === "item"
                  ? undefined
                  : "scale-103 group-hover/media:scale-100 motion-reduce:scale-100",
              )}
            >
              <Image
                alt=""
                className="object-cover"
                draggable={false}
                fill
                loading="eager"
                sizes={imageSizes}
                src={peekImage.url}
              />
            </span>
          ) : null}
        </Link>
      </Morph>

      {hasGallery ? (
        <div
          className={cn(
            "pointer-events-none absolute inset-x-2 top-0 z-10 flex items-center justify-between",
            hasSizes ? "bottom-0 tablet:bottom-11" : "bottom-0",
          )}
        >
          <button
            aria-label={`Previous image for ${title}`}
            className={cn(ARROW_CLASS, tones.left === "dark" ? "text-inverse" : "text-ink")}
            onClick={(event) => {
              if (event.detail > 0) event.currentTarget.blur();
              step(-1);
            }}
            type="button"
          >
            <ChevronLeftIcon aria-hidden="true" className="size-5" strokeWidth={1.5} />
          </button>
          <button
            aria-label={`Next image for ${title}`}
            className={cn(ARROW_CLASS, tones.right === "dark" ? "text-inverse" : "text-ink")}
            onClick={(event) => {
              if (event.detail > 0) event.currentTarget.blur();
              step(1);
            }}
            type="button"
          >
            <ChevronRightIcon aria-hidden="true" className="size-5" strokeWidth={1.5} />
          </button>
        </div>
      ) : null}

      {hasSizes ? (
        <div
          aria-label="Sizes"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 hidden h-11 translate-y-full items-center gap-1 overflow-x-auto overscroll-x-contain border-t border-rule bg-paper px-3 transition-transform duration-(--motion-base) ease-(--ease-standard) [scrollbar-width:none] group-has-[:focus-visible]/media:translate-y-0 group-hover/card:translate-y-0 pointer-coarse:translate-y-0 motion-reduce:transition-none tablet:flex tablet:group-hover/card:duration-(--motion-long) tablet:group-hover/card:ease-(--ease-accent) [&::-webkit-scrollbar]:hidden"
          role="group"
        >
          {sizes.map((size) =>
            size.available ? (
              <Link
                aria-label={`Select size ${size.name} for ${title}`}
                className={cn(SIZE_CLASS, "focus-ring text-ink hover:bg-surface-strong")}
                href={size.href}
                key={size.name}
                prefetch={false}
              >
                {size.name}
              </Link>
            ) : (
              <button
                aria-label={`Size ${size.name} is unavailable for ${title}`}
                className={cn(
                  SIZE_CLASS,
                  "cursor-not-allowed text-ink-muted line-through opacity-50",
                )}
                disabled
                key={size.name}
                type="button"
              >
                {size.name}
              </button>
            ),
          )}
        </div>
      ) : null}

      {hasGallery ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-2.5 z-10 flex justify-center gap-1 tablet:hidden"
          data-slot="gallery-dots"
        >
          {images.map((image, imageIndex) => (
            <span
              className="h-1 w-1 rounded-full bg-ink/30 transition-[width,background-color] duration-(--motion-base) ease-(--ease-standard) data-[active=true]:w-3 data-[active=true]:bg-ink motion-reduce:transition-none"
              data-active={imageIndex === activeIndex}
              key={image.url}
            />
          ))}
        </span>
      ) : null}

      {hasGallery ? (
        <span aria-live="polite" className="sr-only">
          Image {activeIndex + 1} of {images.length}
        </span>
      ) : null}
    </div>
  );
}
