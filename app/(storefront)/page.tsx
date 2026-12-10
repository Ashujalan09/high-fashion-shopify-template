import type { Metadata } from "next";
import Image from "next/image";

import { CampaignFilm } from "@/components/home/campaign-film";
import { MediaTile } from "@/components/home/media-tile";
import { ProductRow } from "@/components/home/product-row";
import { Button } from "@/components/ui/button";
import { Link } from "@/components/ui/link";
import { Page } from "@/components/ui/page";
import { shopConfig } from "@/lib/config";
import { buildAlternates, buildOpenGraph } from "@/lib/seo";

const CATEGORY_LABEL_CLASS =
  "bg-gradient-to-t px-(--gutter) pt-16 pb-6 desktop:bg-none desktop:px-9 desktop:pt-0 desktop:pb-6.5";

const CATEGORY_TILES = [
  {
    href: "/collections/womenswear",
    image: "/reference/design-i/home/collection-denim.jpg",
    label: "Shop for Women",
    labelClassName: `${CATEGORY_LABEL_CLASS} from-black/45 via-black/15 to-transparent text-inverse`,
  },
  {
    href: "/collections/menswear",
    image: "/reference/design-i/home/collection-tailoring.jpg",
    label: "Shop for Men",
    labelClassName: `${CATEGORY_LABEL_CLASS} from-paper/85 via-paper/25 to-transparent text-ink`,
  },
];

export async function generateMetadata(): Promise<Metadata> {
  const title = "Everyday Luxury Clothing";
  const description = "Explore featured clothing, curated collections, and seasonal campaigns.";
  return {
    title: `${title} | ${shopConfig.site.name}`,
    description,
    alternates: buildAlternates({ pathname: "/" }),
    openGraph: buildOpenGraph({
      title,
      description,
      url: "/",
      type: "website",
    }),
  };
}

export default function HomePage() {
  return (
    <Page className="-mt-(--header-total-h) pt-0" data-header-overlay="">
      <section aria-labelledby="campaign-heading" className="relative">
        <div className="relative h-svh min-h-140 overflow-hidden bg-ink-strong desktop:h-[min(100svh,940px)] desktop:min-h-160">
          <CampaignFilm />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-(--header-total-h) bg-gradient-to-b from-paper to-transparent"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-paper/70 from-0% via-paper/25 via-30% to-transparent to-55%"
          />
          <div className="absolute inset-x-0 bottom-0 grid justify-items-start gap-6 px-(--gutter) pb-8 desktop:gap-8 desktop:pb-16">
            <h1 className="type-display-hero rise-in text-ink-strong" id="campaign-heading">
              <span className="block">Control</span> <span className="block">Your Narrative</span>
            </h1>
            <div className="rise-in grid w-full justify-items-start gap-4 [animation-delay:var(--motion-fast)] tablet:flex tablet:items-center tablet:gap-7">
              <Button
                className="w-full tablet:w-auto"
                render={<Link href="/collections/all" />}
                size="xl"
                variant="emphasis"
              >
                Shop the collection
              </Button>
              <Link
                className="type-nav inline-flex min-h-9 items-center text-ink-strong uppercase underline underline-offset-4 hover:opacity-80"
                href="/collections/womenswear"
              >
                Shop Women
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section>
        <h2 className="type-h2 sr-only">New arrivals</h2>
        <ProductRow handle="new-in" variant="home" />
      </section>

      <section>
        <h2 className="type-h2 sr-only">Shop by category</h2>
        <div className="grid tablet:grid-cols-2 tablet:gap-6 tablet:px-6">
          {CATEGORY_TILES.map((tile) => (
            <MediaTile
              className="reveal-on-scroll aspect-square tablet:aspect-[684/700]"
              href={tile.href}
              image={tile.image}
              key={tile.href}
              label={tile.label}
              labelClassName={tile.labelClassName}
            />
          ))}
        </div>
        <Link
          aria-label="Explore the campaign"
          className="reveal-on-scroll relative mx-(--gutter) mt-6 block aspect-[4/3] overflow-hidden bg-ink tablet:aspect-[2/1] desktop:aspect-[1392/369]"
          href="/collections/new-in"
        >
          <Image
            alt=""
            className="object-cover"
            fill
            quality={90}
            sizes="(min-width: 1100px) calc(100vw - 48px), calc(100vw - 32px)"
            src="/reference/design-i/home/banner.jpg"
          />
        </Link>
      </section>
    </Page>
  );
}
