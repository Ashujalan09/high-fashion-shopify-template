import { cn } from "cn";
import Image from "next/image";

import { Morph } from "@/components/motion/morph";
import { type BrowseColorMedia, BrowseProductMedia } from "@/components/product-card/browse-media";
import { ColorAwareBadge, ColorAwarePrice } from "@/components/product-card/color-summary";
import {
  ColorSwatchButtons,
  ColorSwitchProvider,
  SelectedColorLink,
  SelectedColorName,
  SelectedColorNote,
} from "@/components/product-card/color-switch";
import { QuickShop } from "@/components/product-card/quick-shop";
import { WishlistButton } from "@/components/product-card/wishlist-button";
import { Price } from "@/components/product/price";
import { ImagePlaceholder } from "@/components/ui/image-placeholder";
import { Link } from "@/components/ui/link";
import { productMorphName } from "@/lib/motion";
import { applyCardColor, buildProductUrl, getProductStatusBadge } from "@/lib/product";
import { getColorSwatch } from "@/lib/product/color-swatches";
import { isSizeOption } from "@/lib/product/sizes";
import type { ProductCard as ProductCardType } from "@/lib/product/types";

// The default assumes the 2/3/4-column product grid; a surface with a different box passes its own.
const CARD_IMAGE_SIZES = "(min-width: 1100px) 25vw, (min-width: 750px) 33vw, 50vw";

export interface ProductCardProps {
  captionLayout?: "compact" | "row" | "stack";
  className?: string;
  imageSizes?: string;
  loading?: "eager" | "lazy";
  mediaAspect?: "2/3" | "5/9";
  /** Only one card per product may opt in on a page: duplicate morph names cancel the transition. */
  morph?: boolean;
  outOfStockText?: string;
  priority?: boolean;
  product: ProductCardType;
  showActions?: boolean;
  showPrice?: boolean;
  showSwatches?: boolean;
  variant?: "browse" | "cart" | "default";
}

export const PRODUCT_TITLE_MARK_CLASS =
  "underline decoration-1 decoration-transparent underline-offset-4 transition-colors duration-(--motion-underline) ease-(--ease-standard) group-has-[:focus-visible]/card:decoration-current group-hover/card:decoration-current focus-visible:decoration-current motion-reduce:transition-none";

export const PRODUCT_TITLE_LINK_CLASS = `focus-none ${PRODUCT_TITLE_MARK_CLASS}`;

// `truncate` on the heading cannot reach an atomic inline child, so the label carries its own ellipsis.
function ProductTitleLink({
  className,
  colorHrefs,
  colorName,
  href,
  title,
  titleClassName,
}: {
  className?: string;
  colorHrefs?: Record<string, string>;
  colorName?: string;
  href: string;
  title: string;
  titleClassName?: string;
}) {
  const linkClassName = cn(
    PRODUCT_TITLE_LINK_CLASS,
    "inline-flex min-h-9 max-w-full items-center overflow-hidden",
    className,
  );
  const label = (
    <>
      <span className={cn("min-w-0", titleClassName ?? "truncate")}>{title}</span>
      {colorName ? (
        <span className="sr-only">
          , <SelectedColorName fallback={colorName} />
        </span>
      ) : null}
    </>
  );
  return colorHrefs ? (
    <SelectedColorLink className={linkClassName} fallbackHref={href} hrefs={colorHrefs}>
      {label}
    </SelectedColorLink>
  ) : (
    <Link className={linkClassName} href={href}>
      {label}
    </Link>
  );
}

function cardSizes(product: ProductCardType) {
  const sizeOption = product.options?.find((option) => isSizeOption(option.name));
  return (
    sizeOption?.values.map((value) => ({
      available: value.available ?? true,
      href: buildProductUrl(product.handle, [
        ...(product.defaultVariantSelectedOptions ?? []).filter(
          (option) => option.name.toLowerCase() !== sizeOption.name.toLowerCase(),
        ),
        { name: sizeOption.name, value: value.name },
      ]),
      name: value.name,
    })) ?? []
  );
}

const SIZE_NOTE_CLASS = "type-label text-ink tablet:hidden";

// Silent when every size is in stock; a fully sold-out card already carries the badge.
function sizeAvailabilityNote(sizes: Array<{ available: boolean; name: string }>) {
  const inStock = sizes.filter((size) => size.available).map((size) => size.name);
  if (inStock.length === 0 || inStock.length === sizes.length) return undefined;
  if (inStock.length <= 2) return `Only ${inStock.join(", ")} left`;
  const soldOut = sizes.filter((size) => !size.available).map((size) => size.name);
  return `Sold out in ${soldOut.join(", ")}`;
}

function swatchStyle(swatch: { color?: string; image?: string } | undefined) {
  if (!swatch) return undefined;
  return {
    ...(swatch.color ? { backgroundColor: swatch.color } : {}),
    ...(swatch.image ? { backgroundImage: `url(${swatch.image})`, backgroundSize: "cover" } : {}),
  };
}

function cardSwatch(value: { name: string; swatch?: { color?: string; image?: string } }) {
  const color = value.swatch?.color ?? getColorSwatch(value.name);
  return color || value.swatch?.image
    ? { ...value.swatch, ...(color ? { color } : {}) }
    : undefined;
}

function ProductBadge({
  product,
  soldOutLabel,
}: {
  product: ProductCardType;
  soldOutLabel: string;
}) {
  const badge = getProductStatusBadge(product);
  if (!badge) return null;
  return (
    <span
      className="type-label absolute top-2 left-2 z-10 flex min-h-6 items-center border border-rule bg-paper/95 px-2 text-ink-strong"
      data-slot="product-badge"
    >
      {badge.tone === "sold-out" ? soldOutLabel : badge.label}
    </span>
  );
}

export function ProductCard({
  captionLayout = "stack",
  className,
  imageSizes = CARD_IMAGE_SIZES,
  loading = "lazy",
  mediaAspect = "2/3",
  morph = false,
  outOfStockText = "Out of stock",
  priority = false,
  product,
  showActions = true,
  showPrice = true,
  showSwatches = true,
  variant = "default",
}: ProductCardProps) {
  const isBrowse = variant === "browse";
  const isCart = variant === "cart";
  const href = buildProductUrl(product.handle, product.defaultVariantSelectedOptions ?? []);
  const morphName = morph && !isCart ? productMorphName(product.handle) : undefined;
  const colorOption = product.options?.find((option) =>
    option.values.some((value) => cardSwatch(value)),
  );
  const colorValues = colorOption?.values.filter((value) => cardSwatch(value)) ?? [];
  const visibleColorValues = colorValues.slice(0, 4);
  const sizeHrefs = cardSizes(product);
  // Colour cards switch colour in place; only colours that can be bought are switchable.
  const switchColors = product.colorName ? (product.colors ?? []) : [];
  const colorMedia: Record<string, BrowseColorMedia> = {};
  const colorProducts: Record<string, ProductCardType> = {};
  for (const color of switchColors) {
    if (!color.available && color.name !== product.colorName) continue;
    const colorCard = applyCardColor(product, color);
    colorProducts[color.name] = colorCard;
    colorMedia[color.name] = {
      featuredImage: color.image,
      ghost: color.media.ghost,
      href: buildProductUrl(product.handle, colorCard.defaultVariantSelectedOptions ?? []),
      hoverImage: colorCard.hoverImage,
      model: color.media.model,
      sizes: cardSizes(colorCard),
    };
  }
  const colorHrefs = switchColors.length
    ? Object.fromEntries(Object.entries(colorMedia).map(([name, media]) => [name, media.href]))
    : undefined;
  const sizeNote = sizeAvailabilityNote(sizeHrefs);
  const colorSizeNotes = Object.fromEntries(
    Object.entries(colorMedia).map(([name, media]) => [name, sizeAvailabilityNote(media.sizes)]),
  );
  // Four swatches fit the corner; the card's own colour always stays among them.
  const currentColorIndex = switchColors.findIndex((color) => color.name === product.colorName);
  const visibleSwitchColors =
    currentColorIndex >= 4
      ? [
          ...switchColors.slice(0, 3),
          ...switchColors.slice(currentColorIndex, currentColorIndex + 1),
        ]
      : switchColors.slice(0, 4);

  const card = (
    <article
      className={cn("group/card relative flex h-full min-w-0 flex-col", className)}
      data-slot="product-card"
    >
      <div
        className={
          isCart
            ? "relative mx-auto aspect-[2/3] w-full max-w-[250px] overflow-hidden bg-surface desktop:aspect-[250/447]"
            : isBrowse
              ? "relative aspect-[2/3] overflow-hidden bg-paper"
              : cn(
                  "relative overflow-hidden bg-surface",
                  mediaAspect === "5/9" ? "aspect-[5/9]" : "aspect-[2/3]",
                )
        }
      >
        {isBrowse ? (
          <BrowseProductMedia
            colorMedia={colorHrefs ? colorMedia : undefined}
            featuredImage={product.featuredImage}
            hoverImage={product.hoverImage}
            href={href}
            images={product.images}
            imageSizes={imageSizes}
            loading={loading}
            morphName={morphName}
            priority={priority}
            sizes={sizeHrefs}
            title={product.title}
          />
        ) : (
          <Morph name={morphName}>
            <Link
              aria-hidden="true"
              className="focus-none absolute inset-0 block"
              data-morph-name={morphName}
              href={href}
              tabIndex={-1}
            >
              {product.featuredImage ? (
                <Image
                  alt={product.featuredImage.altText || product.title}
                  className="object-cover"
                  fill
                  fetchPriority={priority ? "high" : undefined}
                  loading={loading}
                  sizes={imageSizes}
                  src={product.featuredImage.url}
                />
              ) : (
                <ImagePlaceholder className="size-full" />
              )}
            </Link>
          </Morph>
        )}

        {!isCart ? (
          switchColors.length > 0 ? (
            <ColorAwareBadge outOfStockText={outOfStockText} product={product} />
          ) : (
            <ProductBadge product={product} soldOutLabel={outOfStockText} />
          )
        ) : null}

        {showSwatches && !isCart && switchColors.length > 1 ? (
          <div className="absolute top-2 right-2 z-10">
            <ColorSwatchButtons
              colors={visibleSwitchColors.map((color) => ({
                available: Boolean(colorMedia[color.name]),
                name: color.name,
                style: swatchStyle(cardSwatch(color)),
              }))}
              moreCount={switchColors.length - visibleSwitchColors.length}
              moreHref={buildProductUrl(product.handle, [])}
              title={product.title}
            />
          </div>
        ) : null}

        {showSwatches && !isCart && switchColors.length === 0 && colorValues.length > 1 ? (
          <span className="absolute top-2 right-2 z-10 flex flex-col items-center gap-1.5">
            {visibleColorValues.map((value) => (
              <span
                className="size-3 ring-1 ring-ink/15"
                key={value.name}
                style={swatchStyle(cardSwatch(value))}
              >
                <span className="sr-only">{value.name}</span>
              </span>
            ))}
            {colorValues.length > visibleColorValues.length ? (
              <span className="type-label flex h-4 min-w-4 items-center justify-center bg-paper/85 px-1 text-ink-strong">
                +{colorValues.length - visibleColorValues.length}
              </span>
            ) : null}
          </span>
        ) : null}

        {showActions ? (
          <>
            {!isBrowse ? <WishlistButton colorProducts={colorProducts} product={product} /> : null}
            {!isBrowse ? (
              <QuickShop
                handle={product.handle}
                href={href}
                image={product.featuredImage?.url ?? null}
                label="Quick shop"
                title={product.title}
              />
            ) : null}
          </>
        ) : null}
      </div>

      {isCart ? (
        <div className="flex h-12 items-center justify-between gap-2 px-2 desktop:h-auto desktop:flex-col desktop:items-start desktop:gap-2 desktop:px-6 desktop:pt-6">
          <h3 className="type-meta-semibold min-w-0 truncate text-ink desktop:type-h4">
            <ProductTitleLink
              className="-my-2.5 desktop:my-0 desktop:min-h-0"
              href={href}
              title={product.title}
            />
          </h3>
          {showPrice ? (
            <Price
              amount={product.price.amount}
              className="type-eyebrow shrink-0 text-ink desktop:type-h4"
              currencyCode={product.price.currencyCode}
            />
          ) : null}
        </div>
      ) : isBrowse ? (
        <div className="grid min-w-0 gap-0.5 px-3 pt-2.5 tablet:gap-1 tablet:px-6 desktop:pt-6">
          <div className="flex min-w-0 items-start justify-between gap-2">
            <h3 className="type-caption min-w-0 flex-1 text-ink">
              <ProductTitleLink
                className="min-h-9"
                colorHrefs={colorHrefs}
                colorName={product.colorName}
                href={href}
                title={product.title}
                titleClassName="line-clamp-2 tablet:line-clamp-1"
              />
            </h3>
            {showActions ? (
              <WishlistButton colorProducts={colorProducts} product={product} variant="inline" />
            ) : null}
          </div>
          {showPrice || product.colorName ? (
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5">
              {showPrice ? (
                switchColors.length > 0 ? (
                  <ColorAwarePrice layout="browse" product={product} />
                ) : (
                  <>
                    {product.maxPrice.amount !== product.price.amount ? (
                      <span className="type-body-sm text-ink-muted">From</span>
                    ) : null}
                    <Price
                      amount={product.price.amount}
                      className="type-body-sm text-ink"
                      currencyCode={product.price.currencyCode}
                    />
                    {product.compareAtPrice &&
                    Number(product.compareAtPrice.amount) > Number(product.price.amount) ? (
                      <Price
                        amount={product.compareAtPrice.amount}
                        className="type-body-sm text-ink-muted line-through"
                        currencyCode={product.compareAtPrice.currencyCode}
                      />
                    ) : null}
                  </>
                )
              ) : null}
              {product.colorName ? (
                <span aria-hidden="true" className="type-body-sm min-w-0 truncate text-ink-muted">
                  {showPrice ? <span className="mr-1.5">·</span> : null}
                  <SelectedColorName fallback={product.colorName} />
                </span>
              ) : null}
            </div>
          ) : null}
          {colorHrefs ? (
            <SelectedColorNote
              className={SIZE_NOTE_CLASS}
              fallback={sizeNote}
              notes={colorSizeNotes}
            />
          ) : sizeNote ? (
            <p className={SIZE_NOTE_CLASS}>{sizeNote}</p>
          ) : null}
        </div>
      ) : captionLayout === "compact" ? (
        <div className="grid gap-1 px-3 pt-3 desktop:px-6 desktop:pt-6">
          <h3 className="type-caption min-w-0 truncate text-ink">
            <ProductTitleLink
              colorHrefs={colorHrefs}
              colorName={product.colorName}
              href={href}
              title={product.title}
            />
          </h3>
          {product.colorName ? (
            <p aria-hidden="true" className="type-label truncate text-ink-muted">
              <SelectedColorName fallback={product.colorName} />
            </p>
          ) : null}
          {showPrice ? (
            switchColors.length > 0 ? (
              <ColorAwarePrice layout="compact" product={product} />
            ) : (
              <Price
                amount={product.price.amount}
                className="type-label text-ink"
                currencyCode={product.price.currencyCode}
              />
            )
          ) : null}
        </div>
      ) : captionLayout === "row" ? (
        <div className="flex items-center justify-between gap-3 px-6 py-1.5">
          <h3 className="type-caption min-w-0 truncate text-ink">
            <ProductTitleLink href={href} title={product.title} />
          </h3>
          {showPrice ? (
            <Price
              amount={product.price.amount}
              className="type-caption shrink-0 text-ink-muted"
              currencyCode={product.price.currencyCode}
            />
          ) : null}
        </div>
      ) : (
        <div className="grid gap-1 px-2 pt-2 pb-2">
          <h3 className="type-caption min-w-0 truncate text-ink">
            <ProductTitleLink className="min-h-0" href={href} title={product.title} />
          </h3>
          {showPrice ? (
            <div className="flex flex-wrap items-baseline gap-x-1.5">
              {product.maxPrice.amount !== product.price.amount ? (
                <span className="type-body-sm text-ink-muted">From</span>
              ) : null}
              <Price
                amount={product.price.amount}
                className="type-caption text-ink-muted"
                currencyCode={product.price.currencyCode}
              />
              {product.compareAtPrice &&
              Number(product.compareAtPrice.amount) > Number(product.price.amount) ? (
                <Price
                  amount={product.compareAtPrice.amount}
                  className="type-label text-ink-muted line-through"
                  currencyCode={product.compareAtPrice.currencyCode}
                />
              ) : null}
            </div>
          ) : null}
          {sizeHrefs.length > 0 ? (
            <p className="type-body-sm truncate text-ink-muted">
              {sizeHrefs.map((size) => size.name).join(" ")}
            </p>
          ) : null}
        </div>
      )}
    </article>
  );

  return product.colorName ? (
    <ColorSwitchProvider initialColor={product.colorName}>{card}</ColorSwitchProvider>
  ) : (
    card
  );
}

export function ProductCardSkeleton({
  className,
  mediaAspect = "2/3",
  variant = "default",
}: {
  className?: string;
  mediaAspect?: "2/3" | "5/9";
  variant?: "cart" | "default";
}) {
  if (variant === "cart") {
    return (
      <div className={cn("flex flex-col", className)}>
        <ImagePlaceholder className="mx-auto aspect-[2/3] w-full max-w-[250px] animate-pulse motion-reduce:animate-none desktop:aspect-[250/447]" />
        <div className="flex h-12 items-center justify-between gap-2 px-2 desktop:h-auto desktop:flex-col desktop:items-start desktop:gap-2 desktop:px-6 desktop:pt-6">
          <div className="h-3 w-2/3 animate-pulse bg-surface motion-reduce:animate-none" />
          <div className="h-2.5 w-10 animate-pulse bg-surface motion-reduce:animate-none" />
        </div>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col", className)}>
      <ImagePlaceholder
        className={cn(
          "animate-pulse motion-reduce:animate-none",
          mediaAspect === "5/9" ? "aspect-[5/9]" : "aspect-[2/3]",
        )}
      />
      <div className="grid gap-2 px-2 py-2">
        <div className="h-3 w-full animate-pulse bg-surface motion-reduce:animate-none" />
        <div className="h-3 w-1/3 animate-pulse bg-surface motion-reduce:animate-none" />
      </div>
    </div>
  );
}
