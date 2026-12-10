import type { ProductInput } from "@shopify/hydrogen";

import type { Image, MediaItem } from "@/lib/media/types";
import type { Money } from "@/lib/money/types";
import type { PageInfo } from "@/lib/pagination/types";
import type { SEO } from "@/lib/seo/types";

export type SelectedOptions = Record<string, string>;

export type ProductFormVariant = Pick<
  ProductVariant,
  | "availableForSale"
  | "compareAtPrice"
  | "id"
  | "image"
  | "price"
  | "quantityAvailable"
  | "requiresSellingPlan"
  | "selectedOptions"
  | "sellingPlanAllocations"
  | "title"
> & {
  product: { handle: string; title: string };
  requiresBundleConfiguration: boolean;
};

// The store only forwards `swatch` per value, so the variant thumbnail rides along with it.
export interface ProductFormSwatch extends OptionValueSwatch {
  variantImage?: string;
}

export type ProductFormInput = ProductInput<ProductFormVariant> & {
  options: Array<{
    name: string;
    optionValues: Array<{
      firstSelectableVariant: ProductFormVariant | null;
      name: string;
      swatch?: ProductFormSwatch;
    }>;
  }>;
};

interface OptionValueState {
  available: boolean;
  crossProduct: boolean;
  exists: boolean;
  href: string;
  image?: string;
  name: string;
  selected: boolean;
  swatch?: OptionValueSwatch;
}

export interface OptionGroupState {
  name: string;
  values: OptionValueState[];
}

export interface ProductCardColor {
  available: boolean;
  compareAtPrice?: Money;
  image: Image | null;
  /** True when an active colour filter selects this colour. */
  isFilterMatch: boolean;
  /** This colour's own photos, from variant metafields; empty until the merchant tags them. */
  media: { ghost: Image[]; model: Image[] };
  maxPrice: Money;
  name: string;
  /** Option values with stock counted within this colour only. */
  options: ProductCard["options"];
  price: Money;
  selectedOptions: SelectedOption[];
  swatch?: OptionValueSwatch;
  totalInventory?: number | null;
}

export interface ProductCard {
  availableForSale: boolean;
  /** Set on the per-colour cards collection and search grids render. */
  colorName?: string;
  colors?: ProductCardColor[];
  compareAtPrice?: Money;
  defaultVariantSelectedOptions?: SelectedOption[];
  featuredImage: Image | null;
  handle: string;
  hoverImage?: Image | null;
  id: string;
  images?: Image[];
  isGiftCard: boolean;
  maxPrice: Money;
  options?: Array<{
    name: string;
    values: Array<{ available?: boolean; name: string; swatch?: OptionValueSwatch }>;
  }>;
  price: Money;
  productType?: string;
  tags?: string[];
  title: string;
  totalInventory?: number | null;
  vendor?: string;
}

export interface QuickShopProduct {
  availableForSale: boolean;
  form: ProductFormInput;
  hasOptions: boolean;
  image: string | null;
  title: string;
}

export interface RecentlyViewedProduct {
  featuredImage: Image | null;
  handle: string;
  id: string;
  price: Money;
  title: string;
}

export interface ProductPage {
  pageInfo: PageInfo;
  products: ProductCard[];
}

export interface ProductDetails extends ProductCard {
  /** Sparse variant cache around the default variant; feeds Hydrogen's product form store. */
  adjacentVariants: ProductVariant[];
  allVariantsInStock: boolean;
  category?: Category | null;
  compareAtPriceRange?: {
    maxVariantPrice: Money;
    minVariantPrice: Money;
  };
  currencyCode: string;
  defaultVariant?: ProductVariant;
  defaultVariantSku?: string;
  description: string;
  descriptionHtml: string;
  encodedVariantAvailability?: string;
  encodedVariantExistence?: string;
  hasUniformPricing: boolean;
  images: Image[];
  media: MediaItem[];
  options: ProductOption[];
  priceRange: {
    maxVariantPrice: Money;
    minVariantPrice: Money;
  };
  seo: SEO;
  updatedAt: string;
  /** Only populated by fetchProductWithVariants for Eve; the PDP and Markdown omit it. */
  variants?: ProductVariant[];
  variantsComplete: boolean;
  variantsCount: number;
}

export interface ProductVariant {
  availableForSale: boolean;
  bundleParents: ProductVariantReference[];
  compareAtPrice?: Money;
  components: ProductVariantComponent[];
  id: string;
  image: Image | null;
  price: Money;
  /** Null when the store does not expose inventory to the storefront token. */
  quantityAvailable?: number | null;
  /** Differs from the page's handle for combined-listing option values. */
  productHandle: string;
  productTitle: string;
  requiresComponents: boolean;
  requiresSellingPlan: boolean;
  selectedOptions: SelectedOption[];
  // Only the first 100 allocations are loaded.
  sellingPlanAllocations: SellingPlanAllocation[];
  title: string;
}

export interface SellingPlanAllocation {
  compareAtPrice: Money;
  price: Money;
  sellingPlan: {
    description?: string | null;
    id: string;
    name: string;
    recurringDeliveries: boolean;
  };
}

export interface ProductVariantComponent {
  quantity: number;
  variant: ProductVariantReference;
}

export interface ProductVariantReference {
  id: string;
  image: Image | null;
  product: {
    featuredImage: Image | null;
    handle: string;
    id: string;
    title: string;
  };
  title: string;
}

export interface ProductOption {
  id: string;
  name: string;
  values: OptionValue[];
}

export interface OptionValueSwatch {
  color?: string;
  image?: string;
}

export interface OptionValue {
  firstSelectableVariant?: ProductVariant;
  id: string;
  image?: string;
  name: string;
  swatch?: OptionValueSwatch;
}

export interface SelectedOption {
  name: string;
  value: string;
}

export interface Category {
  ancestors: Category[];
  id: string;
  name: string;
}
