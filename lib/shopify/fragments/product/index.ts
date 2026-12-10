import { gql } from "@shopify/hydrogen";

import { BUNDLE_RELATIONSHIPS_FRAGMENT } from "@/lib/shopify/fragments/bundle";
import { TAXONOMY_CATEGORY_FRAGMENT } from "@/lib/shopify/fragments/taxonomy";
import { PRODUCT_VARIANT_FRAGMENT } from "@/lib/shopify/fragments/variant";

// Money and Image selections are inlined so diamond-shaped fragment composition never emits one leaf fragment twice.

export const PRODUCT_FRAGMENT = gql(
  `#graphql
  fragment ProductFields on Product {
    id
    title
    handle
    description
    descriptionHtml
    productType
    vendor
    updatedAt
    availableForSale
    isGiftCard
    featuredImage {
      url
        altText
        width
        height
    }
    # Shopify allows 250 media per product; 50 covers the catalog without making every PDP payload unbounded.
    media(first: 50) {
      edges {
        node {
          __typename
          ... on MediaImage {
            image {
              url
        altText
        width
        height
            }
          }
          ... on Video {
            previewImage {
              url
        altText
        width
        height
            }
            sources {
              url
              mimeType
              width
              height
            }
          }
        }
      }
    }
    priceRange {
      minVariantPrice {
        amount
        currencyCode
      }
      maxVariantPrice {
        amount
        currencyCode
      }
    }
    compareAtPriceRange {
      minVariantPrice {
        amount
        currencyCode
      }
      maxVariantPrice {
        amount
        currencyCode
      }
    }
    encodedVariantExistence
    encodedVariantAvailability
    variantsCount {
      count
    }
    selectedOrFirstAvailableVariant {
      ...ProductVariantFields
      sku
    }
    options {
      id
      name
      optionValues {
        name
        swatch {
          color
          image {
            previewImage {
              url
            }
          }
        }
        firstSelectableVariant {
          ...ProductVariantFields
        }
      }
    }
    adjacentVariants {
      ...ProductVariantFields
    }
    seo {
      title
      description
    }
    category {
      ...TaxonomyCategoryFields
    }
  }
`,
  [PRODUCT_VARIANT_FRAGMENT, TAXONOMY_CATEGORY_FRAGMENT],
);

export const PRODUCT_WITH_VARIANTS_FRAGMENT = gql(
  `#graphql
  fragment ProductWithVariantsFields on Product {
    ...ProductFields
    selectedOrFirstAvailableVariant {
      ...BundleRelationshipFields
    }
    variants(first: 250) {
      pageInfo {
        hasNextPage
      }
      edges {
        node {
          ...ProductVariantFields
          ...BundleRelationshipFields
        }
      }
    }
  }
`,
  [BUNDLE_RELATIONSHIPS_FRAGMENT, PRODUCT_FRAGMENT],
);

export const PRODUCT_CARD_FRAGMENT = gql(
  `#graphql
  fragment ProductCardFields on Product {
    id
    title
    handle
    productType
    vendor
    availableForSale
    isGiftCard
    tags
    totalInventory
    featuredImage {
      url
        altText
        width
        height
    }
    priceRange {
      minVariantPrice {
        amount
        currencyCode
      }
      maxVariantPrice {
        amount
        currencyCode
      }
    }
    compareAtPriceRange {
      minVariantPrice {
        amount
        currencyCode
      }
    }
    selectedOrFirstAvailableVariant {
      quantityAvailable
      selectedOptions {
        name
        value
      }
    }
  }
`,
);

// Colour options and variant stock only: enough to count the cards a collection grid renders, without images or prices.
export const PRODUCT_COLOR_COUNT_FRAGMENT = gql(
  `#graphql
  fragment ProductColorCountFields on Product {
    options {
      name
      optionValues {
        name
        swatch {
          color
          image {
            previewImage {
              url
            }
          }
        }
        firstSelectableVariant {
          availableForSale
        }
      }
    }
    variants(first: 100) {
      pageInfo {
        hasNextPage
      }
      nodes {
        availableForSale
        selectedOptions {
          name
          value
        }
      }
    }
  }
`,
);

export const FILTERABLE_PRODUCT_CARD_FRAGMENT = gql(
  `#graphql
  fragment FilterableProductCardFields on Product {
    ...ProductCardFields
    images(first: 20) {
      nodes {
        url
        altText
        width
        height
      }
    }
    # Per-colour stock and price: firstSelectableVariant ignores availability, so cards read the variants.
    variants(first: 100) {
      pageInfo {
        hasNextPage
      }
      nodes {
        availableForSale
        compareAtPrice {
          amount
          currencyCode
        }
        price {
          amount
          currencyCode
        }
        quantityAvailable
        selectedOptions {
          name
          value
        }
      }
    }
    options {
      name
      optionValues {
        name
        swatch {
          color
          image {
            previewImage {
              url
            }
          }
        }
        firstSelectableVariant {
          availableForSale
          image {
            url
            altText
            width
            height
          }
          selectedOptions {
            name
            value
          }
          modelImages: metafield(namespace: "custom", key: "model_images") {
            references(first: 3) {
              nodes {
                __typename
                ... on MediaImage {
                  image {
                    url
                    altText
                    width
                    height
                  }
                }
              }
            }
          }
          ghostImages: metafield(namespace: "custom", key: "ghost_images") {
            references(first: 3) {
              nodes {
                __typename
                ... on MediaImage {
                  image {
                    url
                    altText
                    width
                    height
                  }
                }
              }
            }
          }
        }
      }
    }
  }
`,
  [PRODUCT_CARD_FRAGMENT],
);
