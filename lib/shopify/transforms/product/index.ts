import { flattenConnection } from "@shopify/hydrogen";

import type { Image, MediaItem } from "@/lib/media/types";
import { isSizeOption, sortSizeValues } from "@/lib/product/sizes";
import type {
  Category,
  OptionValue,
  OptionValueSwatch,
  ProductCard,
  ProductCardColor,
  ProductDetails,
  ProductOption,
  ProductVariant,
  ProductVariantComponent,
  ProductVariantReference,
} from "@/lib/product/types";
import type {
  ShopifyBundleComponentVariant,
  ShopifyCategory,
  ShopifyColorCountProduct,
  ShopifyImage,
  ShopifyMediaNode,
  ShopifyOption,
  ShopifyOptionValueSwatch,
  ShopifyProduct,
  ShopifyProductCard,
  ShopifyVariant,
} from "@/lib/shopify/transforms/product/types";

const MAX_IMAGE_WIDTH = 1920;

export function resizedImageUrl(url: string, width: number) {
  if (
    width <= MAX_IMAGE_WIDTH ||
    !/cdn\.shopify\.com|politesocietyshop\.com\/cdn\/shop/.test(url)
  ) {
    return url;
  }
  const parsed = new URL(url);
  parsed.searchParams.set("width", String(MAX_IMAGE_WIDTH));
  return parsed.toString();
}

export function transformImage(image: ShopifyImage | null | undefined): Image | null {
  if (!image) return null;
  const originalWidth = image.width ?? 0;
  const originalHeight = image.height ?? 0;
  const width = originalWidth > MAX_IMAGE_WIDTH ? MAX_IMAGE_WIDTH : originalWidth;
  const height =
    originalWidth > MAX_IMAGE_WIDTH && originalHeight > 0
      ? Math.round((originalHeight * MAX_IMAGE_WIDTH) / originalWidth)
      : originalHeight;
  return {
    url: resizedImageUrl(image.url, originalWidth),
    altText: image.altText ?? "",
    width,
    height,
  };
}

function extractMediaFromProduct(product: ShopifyProduct): {
  images: Image[];
  media: MediaItem[];
} {
  const images: Image[] = [];
  const media: MediaItem[] = [];

  for (const node of flattenConnection<ShopifyMediaNode>(product.media)) {
    if (node.__typename === "MediaImage") {
      const img = transformImage(node.image);
      if (img) {
        images.push(img);
        media.push({ image: img, type: "image" });
      }
    } else if (node.__typename === "Video") {
      const mp4Sources = node.sources.filter((s) => s.mimeType.startsWith("video/mp4"));
      const bestSource = mp4Sources.sort((a, b) => b.width - a.width)[0] ?? node.sources[0];
      if (bestSource) {
        media.push({
          type: "video",
          video: {
            url: bestSource.url,
            previewImage: transformImage(node.previewImage),
            width: bestSource.width,
            height: bestSource.height,
          },
        });
      }
    }
  }

  return { images, media };
}

function transformCategory(category: ShopifyCategory | null | undefined): Category | null {
  if (!category) return null;
  const cappedAncestors = category.ancestors.slice(-2);
  return {
    id: category.id,
    name: category.name,
    ancestors: cappedAncestors.map((a) => ({
      id: a.id,
      name: a.name,
      ancestors: [],
    })),
  };
}

function transformVariantReference(
  variant: ShopifyBundleComponentVariant,
): ProductVariantReference {
  return {
    id: variant.id,
    image: transformImage(variant.image),
    product: {
      featuredImage: transformImage(variant.product.featuredImage),
      handle: variant.product.handle,
      id: variant.product.id,
      title: variant.product.title,
    },
    title: variant.title,
  };
}

function transformBundleComponent(component: {
  quantity: number;
  productVariant: ShopifyBundleComponentVariant;
}): ProductVariantComponent {
  return {
    quantity: component.quantity,
    variant: transformVariantReference(component.productVariant),
  };
}

export function transformVariant(variant: ShopifyVariant): ProductVariant {
  return {
    id: variant.id,
    title: variant.title,
    availableForSale: variant.availableForSale,
    quantityAvailable: variant.quantityAvailable,
    price: variant.price,
    compareAtPrice: variant.compareAtPrice ?? undefined,
    productHandle: variant.product.handle,
    productTitle: variant.product.title,
    selectedOptions: variant.selectedOptions,
    image: transformImage(variant.image),
    bundleParents: variant.groupedBy?.nodes.map(transformVariantReference) ?? [],
    components: variant.components?.nodes.map(transformBundleComponent) ?? [],
    requiresComponents: variant.requiresComponents ?? false,
    requiresSellingPlan: variant.product.requiresSellingPlan,
    sellingPlanAllocations: variant.sellingPlanAllocations.nodes.map((allocation) => {
      const adjustment = allocation.priceAdjustments[0];
      return {
        compareAtPrice: adjustment?.compareAtPrice ?? variant.compareAtPrice ?? variant.price,
        price: adjustment?.price ?? variant.price,
        sellingPlan: allocation.sellingPlan,
      };
    }),
  };
}

function transformSwatch(swatch: ShopifyOptionValueSwatch): OptionValueSwatch | undefined {
  if (!swatch) return undefined;
  const result: OptionValueSwatch = {};
  if (swatch.color) result.color = swatch.color;
  if (swatch.image?.previewImage?.url) result.image = swatch.image.previewImage.url;
  if (!result.color && !result.image) return undefined;
  return result;
}

function transformOption(option: ShopifyOption): ProductOption {
  const optionValues = isSizeOption(option.name)
    ? sortSizeValues(option.optionValues)
    : option.optionValues;
  return {
    id: option.id,
    name: option.name,
    values: optionValues.map((value): OptionValue => {
      const firstSelectableVariant = value.firstSelectableVariant
        ? transformVariant(value.firstSelectableVariant)
        : undefined;
      return {
        firstSelectableVariant,
        id: value.name,
        image: firstSelectableVariant?.image?.url,
        name: value.name,
        swatch: transformSwatch(value.swatch),
      };
    }),
  };
}

function transformProductCard(
  product: ShopifyProductCard,
  selectedColors: readonly string[] = [],
): ProductCard {
  const defaultVariant = product.selectedOrFirstAvailableVariant;
  const colorOption = product.options?.find(
    (option) =>
      option.name.toLowerCase().includes("colo") ||
      option.optionValues.some((value) => value.swatch?.color || value.swatch?.image),
  );
  const selected = new Set(selectedColors.map((color) => color.toLowerCase()));
  const matchedVariant = colorOption?.optionValues.find((value) =>
    selected.has(value.name.toLowerCase()),
  )?.firstSelectableVariant;
  const variantsConnection = product.variants;
  const variants = variantsConnection?.nodes;
  // A truncated variant page cannot decide per-colour stock, so it falls back to the first variant.
  const variantsComplete = variantsConnection?.pageInfo?.hasNextPage === false;
  const colors = colorOption?.optionValues.flatMap((value): ProductCardColor[] => {
    const firstVariant = value.firstSelectableVariant;
    if (!firstVariant) return [];
    const colorVariants = variants?.filter((variant) =>
      hasOptionValue(variant, colorOption.name, value.name),
    );
    const knownVariants = variantsComplete && colorVariants?.length ? colorVariants : undefined;
    const firstAvailable = knownVariants?.find((variant) => variant.availableForSale);
    const summary = knownVariants ? summarizeCardVariants(knownVariants) : undefined;
    return [
      {
        available: knownVariants ? Boolean(firstAvailable) : firstVariant.availableForSale,
        compareAtPrice: summary?.compareAtPrice ?? product.compareAtPriceRange.minVariantPrice,
        image: transformImage(firstVariant.image),
        isFilterMatch: selected.has(value.name.toLowerCase()),
        maxPrice: summary?.maxPrice ?? product.priceRange.maxVariantPrice,
        media: {
          ghost: transformReferencedImages(firstVariant.ghostImages),
          model: transformReferencedImages(firstVariant.modelImages),
        },
        name: value.name,
        options: transformCardOptions(product, knownVariants),
        price: summary?.price ?? product.priceRange.minVariantPrice,
        selectedOptions: (firstAvailable ?? firstVariant).selectedOptions,
        swatch: transformSwatch(value.swatch),
        totalInventory: summary?.totalInventory ?? product.totalInventory,
      },
    ];
  });
  const matchedColor = colors?.find((color) => color.isFilterMatch);
  const featuredImage = matchedVariant?.image ?? product.featuredImage;
  // Shopify appends CDN rendition parameters; strip them so the carousel never repeats the featured image.
  const featuredUrl = featuredImage?.url.split("?")[0];
  const transformedFeatured = transformImage(featuredImage);
  const seenUrls = new Set(featuredUrl ? [featuredUrl] : []);
  const extraImages: Image[] = [];
  for (const node of product.images?.nodes ?? []) {
    const baseUrl = node.url.split("?")[0];
    if (seenUrls.has(baseUrl)) continue;
    seenUrls.add(baseUrl);
    const transformed = transformImage(node);
    if (transformed) extraImages.push(transformed);
  }
  const images = transformedFeatured ? [transformedFeatured, ...extraImages] : extraImages;

  return {
    id: product.id,
    handle: product.handle,
    title: product.title,
    tags: product.tags,
    totalInventory: product.totalInventory,
    colors,
    featuredImage: transformedFeatured,
    hoverImage: extraImages[0] ?? null,
    images,
    options: transformCardOptions(product, variantsComplete ? variants : undefined),
    price: product.priceRange.minVariantPrice,
    maxPrice: product.priceRange.maxVariantPrice,
    compareAtPrice: product.compareAtPriceRange.minVariantPrice,
    productType: product.productType || undefined,
    vendor: product.vendor || undefined,
    availableForSale: product.availableForSale,
    isGiftCard: product.isGiftCard,
    defaultVariantSelectedOptions:
      matchedColor?.selectedOptions ?? defaultVariant?.selectedOptions ?? [],
  };
}

type ShopifyCardVariant = NonNullable<ShopifyProductCard["variants"]>["nodes"][number];

// Price and stock for one colour, taken from that colour's variants only.
function summarizeCardVariants(variants: readonly ShopifyCardVariant[]) {
  const [first] = variants;
  if (!first) return undefined;
  let price = first.price;
  let maxPrice = first.price;
  let compareAtPrice: ShopifyCardVariant["compareAtPrice"] = null;
  let inventory = 0;
  let inventoryKnown = true;
  for (const variant of variants) {
    if (Number(variant.price.amount) < Number(price.amount)) price = variant.price;
    if (Number(variant.price.amount) > Number(maxPrice.amount)) maxPrice = variant.price;
    const compareAt = variant.compareAtPrice;
    if (
      compareAt &&
      Number(compareAt.amount) > Number(variant.price.amount) &&
      (!compareAtPrice || Number(compareAt.amount) < Number(compareAtPrice.amount))
    ) {
      compareAtPrice = compareAt;
    }
    if (variant.quantityAvailable === null || variant.quantityAvailable === undefined) {
      inventoryKnown = false;
    } else {
      inventory += variant.quantityAvailable;
    }
  }
  return {
    compareAtPrice,
    maxPrice,
    price,
    totalInventory: inventoryKnown ? inventory : undefined,
  };
}

type ShopifyReferencedImages =
  | {
      references?: {
        nodes: ReadonlyArray<{ __typename: string; image?: ShopifyImage | null }>;
      } | null;
    }
  | null
  | undefined;

// Only MediaImage references count; other reference types carry no photo.
function transformReferencedImages(metafield: ShopifyReferencedImages): Image[] {
  return (metafield?.references?.nodes ?? []).flatMap((node) => {
    if (node.__typename !== "MediaImage") return [];
    const image = transformImage(node.image);
    return image ? [image] : [];
  });
}

function hasOptionValue(variant: ShopifyCardVariant, name: string, value: string): boolean {
  return variant.selectedOptions.some((option) => option.name === name && option.value === value);
}

// Without variants an option value's stock falls back to its first variant, which ignores the other options.
function transformCardOptions(
  product: ShopifyProductCard,
  variants: readonly ShopifyCardVariant[] | undefined,
): ProductCard["options"] {
  return product.options?.map((option) => {
    const values = option.optionValues.map((value) => ({
      available: variants
        ? variants.some(
            (variant) =>
              variant.availableForSale && hasOptionValue(variant, option.name, value.name),
          )
        : (value.firstSelectableVariant?.availableForSale ?? true),
      name: value.name,
      swatch: transformSwatch(value.swatch),
    }));
    return {
      name: option.name,
      values: isSizeOption(option.name) ? sortSizeValues(values) : values,
    };
  });
}

export function transformFilteredShopifyProductCard(
  product: ShopifyProductCard,
  selectedColors: readonly string[],
): ProductCard {
  return transformProductCard(product, selectedColors);
}

export function transformShopifyProductCard(product: ShopifyProductCard): ProductCard {
  return transformProductCard(product);
}

// Mirrors transformProductCard and splitProductCardByColor: one card per in-stock colour, or one card when none is.
export function countShopifyProductColorCards(product: ShopifyColorCountProduct): number {
  const colorOption = product.options.find(
    (option) =>
      option.name.toLowerCase().includes("colo") ||
      option.optionValues.some((value) => value.swatch?.color || value.swatch?.image),
  );
  if (!colorOption) return 1;
  const variants = product.variants.nodes;
  const variantsComplete = product.variants.pageInfo.hasNextPage === false;
  const colorAvailability = colorOption.optionValues.flatMap((value) => {
    const firstVariant = value.firstSelectableVariant;
    if (!firstVariant) return [];
    const colorVariants = variants.filter((variant) =>
      variant.selectedOptions.some(
        (option) => option.name === colorOption.name && option.value === value.name,
      ),
    );
    if (variantsComplete && colorVariants.length > 0) {
      return [colorVariants.some((variant) => variant.availableForSale)];
    }
    return [firstVariant.availableForSale];
  });
  if (colorAvailability.length === 0) return 1;
  return Math.max(1, colorAvailability.filter(Boolean).length);
}

function hasUniformPriceRange(product: ShopifyProduct): boolean {
  const { compareAtPriceRange, priceRange } = product;
  if (priceRange.minVariantPrice.amount !== priceRange.maxVariantPrice.amount) return false;
  if (priceRange.minVariantPrice.currencyCode !== priceRange.maxVariantPrice.currencyCode) {
    return false;
  }
  return compareAtPriceRange.minVariantPrice.amount === compareAtPriceRange.maxVariantPrice.amount;
}

export function transformShopifyProductDetails(product: ShopifyProduct): ProductDetails {
  const variants = product.variants
    ? flattenConnection(product.variants).map(transformVariant)
    : undefined;
  const defaultVariant = product.selectedOrFirstAvailableVariant
    ? transformVariant(product.selectedOrFirstAvailableVariant)
    : (variants?.find((v) => v.availableForSale) ?? variants?.[0]);
  return {
    id: product.id,
    handle: product.handle,
    title: product.title,
    featuredImage: transformImage(product.featuredImage),
    price: product.priceRange.minVariantPrice,
    maxPrice: product.priceRange.maxVariantPrice,
    compareAtPrice: product.compareAtPriceRange.minVariantPrice,
    productType: product.productType || undefined,
    vendor: product.vendor || undefined,
    availableForSale: product.availableForSale,
    isGiftCard: product.isGiftCard,
    adjacentVariants: product.adjacentVariants.map(transformVariant),
    allVariantsInStock:
      !product.encodedVariantExistence ||
      product.encodedVariantExistence === product.encodedVariantAvailability,
    hasUniformPricing: hasUniformPriceRange(product),
    variantsCount: product.variantsCount?.count ?? variants?.length ?? 0,
    defaultVariant,
    defaultVariantSelectedOptions: defaultVariant?.selectedOptions ?? [],
    defaultVariantSku: product.selectedOrFirstAvailableVariant?.sku || undefined,
    description: product.description,
    descriptionHtml: product.descriptionHtml,
    encodedVariantAvailability: product.encodedVariantAvailability ?? undefined,
    encodedVariantExistence: product.encodedVariantExistence ?? undefined,
    ...extractMediaFromProduct(product),
    variants,
    variantsComplete: Boolean(
      variants?.length && product.variants?.pageInfo?.hasNextPage === false,
    ),
    options: product.options.map(transformOption),
    seo: {
      title: product.seo.title || product.title,
      description: product.seo.description || product.description,
    },
    category: transformCategory(product.category),
    updatedAt: product.updatedAt,
    priceRange: product.priceRange,
    compareAtPriceRange: product.compareAtPriceRange,
    currencyCode: product.priceRange.minVariantPrice.currencyCode,
  };
}
