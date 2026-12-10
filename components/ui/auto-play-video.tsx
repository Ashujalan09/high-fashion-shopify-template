"use client";

import { cn } from "cn";
import { PauseIcon, PlayIcon } from "lucide-react";
import Image from "next/image";
import { type ComponentProps, useEffect, useRef, useState, useSyncExternalStore } from "react";

interface AutoPlayVideoPreviewImage {
  src: string;
  alt: string;
}

interface AutoPlayVideoProps extends Omit<
  ComponentProps<"video">,
  "autoPlay" | "loop" | "muted" | "onCanPlay" | "playsInline" | "preload" | "ref"
> {
  controlClassName?: string;
  previewImage?: AutoPlayVideoPreviewImage | null;
  previewImageFetchPriority?: "auto" | "high" | "low";
  previewImageLoading?: "eager" | "lazy";
  priority?: boolean;
  previewImageSizes?: string;
}

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeToReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function prefersReducedMotion() {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

export function AutoPlayVideo({
  controlClassName,
  previewImage,
  previewImageFetchPriority,
  previewImageLoading,
  previewImageSizes = "100vw",
  priority = false,
  className,
  ...props
}: AutoPlayVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoReady, setVideoReady] = useState(false);
  const [playRequested, setPlayRequested] = useState<boolean>();
  const reducedMotion = useSyncExternalStore(
    subscribeToReducedMotion,
    prefersReducedMotion,
    () => false,
  );
  const playing = playRequested ?? !reducedMotion;

  useEffect(() => {
    const el = videoRef.current;
    // A priority video can start playing from the server HTML before hydration attaches onPlaying.
    if (el && !el.paused && el.readyState >= HTMLMediaElement.HAVE_FUTURE_DATA) setVideoReady(true);
  }, []);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    if (!playing) {
      el.pause();
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          el.play().catch(() => {});
        } else {
          el.pause();
        }
      },
      { threshold: 0.25 },
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
    };
  }, [playing]);

  return (
    <>
      {previewImage && !videoReady && (
        <Image
          src={previewImage.src}
          alt={previewImage.alt}
          fill
          className={cn("object-cover", className)}
          sizes={previewImageSizes}
          fetchPriority={previewImageFetchPriority}
          loading={previewImageLoading}
          preload={previewImageFetchPriority === "high"}
          draggable={false}
        />
      )}
      <video
        ref={videoRef}
        autoPlay={priority}
        muted
        loop
        playsInline
        preload={priority ? "auto" : "metadata"}
        onLoadedData={() => {
          if (!playing) setVideoReady(true);
        }}
        onPlaying={() => setVideoReady(true)}
        className={cn(className, !videoReady && "opacity-0")}
        {...props}
      />
      <button
        type="button"
        aria-label={playing ? "Pause video" : "Play video"}
        className={cn(
          "focus-ring absolute right-2.5 bottom-2.5 z-10 flex size-9 cursor-pointer items-center justify-center bg-paper/80 text-ink backdrop-blur-sm transition-colors hover:bg-paper",
          controlClassName,
        )}
        onClick={() => setPlayRequested(!playing)}
      >
        {playing ? <PauseIcon className="size-4" /> : <PlayIcon className="size-4" />}
      </button>
    </>
  );
}
