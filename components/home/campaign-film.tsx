import { getImageProps } from "next/image";

import { AutoPlayVideo } from "@/components/ui/auto-play-video";

const LANDSCAPE = "(orientation: landscape)";

export function CampaignFilm() {
  const common = { alt: "", quality: 90, sizes: "100vw" };
  const {
    props: { src: landscapeSrc, srcSet: landscapeSrcSet },
  } = getImageProps({
    ...common,
    height: 1080,
    src: "/brand/hero-landing-poster-desktop.jpg",
    width: 1920,
  });
  const {
    props: { srcSet: portraitSrcSet, ...poster },
  } = getImageProps({
    ...common,
    fetchPriority: "high",
    height: 1080,
    loading: "eager",
    src: "/brand/hero-landing-poster-mobile.jpg",
    width: 810,
  });

  return (
    <>
      <picture>
        <source media={LANDSCAPE} srcSet={landscapeSrcSet ?? landscapeSrc} />
        <img
          {...poster}
          className="absolute inset-0 size-full object-cover"
          draggable={false}
          srcSet={portraitSrcSet}
        />
      </picture>
      {/* Portrait screens get a pre-cropped film; the poster is each film's first frame, so the swap is seamless. */}
      <AutoPlayVideo
        aria-label="Campaign film"
        className="absolute inset-0 size-full object-cover transition-opacity duration-(--motion-long) ease-(--ease-standard)"
        controlClassName="top-[calc(var(--header-total-h)+--spacing(2))] right-(--gutter) bottom-auto desktop:top-auto desktop:bottom-16"
        priority
      >
        <source media={LANDSCAPE} src="/brand/hero-landing-desktop.webm" type="video/webm" />
        <source src="/brand/hero-landing-mobile.webm" type="video/webm" />
      </AutoPlayVideo>
    </>
  );
}
