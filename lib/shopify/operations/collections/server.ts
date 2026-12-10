import { flattenConnection, gql } from "@shopify/hydrogen";

import type { Collection, CollectionWithThumbnail } from "@/lib/collections/types";
import { shopConfig } from "@/lib/config";
import type { CommerceLocale } from "@/lib/config/types";
import { assertStorefrontOk } from "@/lib/shopify/errors/server";
import { COLLECTION_FIELDS_FRAGMENT } from "@/lib/shopify/fragments/collection";
import { PRODUCT_COLOR_COUNT_FRAGMENT } from "@/lib/shopify/fragments/product";
import { storefront } from "@/lib/shopify/storefront/server";
import {
  transformShopifyCollection,
  transformShopifyCollections,
} from "@/lib/shopify/transforms/collection";
import { countShopifyProductColorCards } from "@/lib/shopify/transforms/product";

const GET_COLLECTION_QUERY = gql(
  `#graphql
  query getCollection($handle: String!, $country: CountryCode, $language: LanguageCode) @inContext(country: $country, language: $language) {
    collection(handle: $handle) {
      ...CollectionFields
    }
  }
`,
  [COLLECTION_FIELDS_FRAGMENT],
);

const GET_COLLECTIONS_QUERY = gql(
  `#graphql
  query getCollections($first: Int!, $country: CountryCode, $language: LanguageCode) @inContext(country: $country, language: $language) {
    collections(first: $first) {
      edges {
        node {
          ...CollectionFields
        }
      }
    }
  }
`,
  [COLLECTION_FIELDS_FRAGMENT],
);

const COLLECTION_PRODUCT_COUNT_QUERY = gql(
  `#graphql
  query collectionProductCount($handle: String!, $first: Int!, $after: String, $country: CountryCode, $language: LanguageCode) @inContext(country: $country, language: $language) {
    collection(handle: $handle) {
      products(first: $first, after: $after) {
        nodes {
          ...ProductColorCountFields
        }
        pageInfo {
          hasNextPage
          endCursor
        }
      }
    }
  }
`,
  [PRODUCT_COLOR_COUNT_FRAGMENT],
);

const COUNT_PAGE_SIZE = 100;
const COUNT_PAGE_LIMIT = 10;

async function fetchCollectionProductCountPage({
  after,
  handle,
  locale,
}: {
  after: string | null;
  handle: string;
  locale: CommerceLocale;
}) {
  const response = await storefront.request(COLLECTION_PRODUCT_COUNT_QUERY, {
    locale,
    variables: { after, first: COUNT_PAGE_SIZE, handle },
  });
  assertStorefrontOk(response, "collectionProductCount");
  return response.data.collection?.products;
}

// The Storefront collection connection has no total; ten pages of 100 cover a catalog without an unbounded walk. Counts colour cards, matching the grid.
export async function fetchCollectionProductCount({
  handle,
  locale = shopConfig.localization,
}: {
  handle: string;
  locale?: CommerceLocale;
}): Promise<number> {
  let count = 0;
  let after: string | null = null;

  for (let page = 0; page < COUNT_PAGE_LIMIT; page += 1) {
    const products = await fetchCollectionProductCountPage({ after, handle, locale });
    if (!products) return count;

    count += products.nodes.reduce(
      (total, product) => total + countShopifyProductColorCards(product),
      0,
    );
    if (!products.pageInfo.hasNextPage || !products.pageInfo.endCursor) return count;
    after = products.pageInfo.endCursor;
  }

  return count;
}

const GET_COLLECTIONS_WITH_FEATURED_IMAGE_QUERY = gql(
  `#graphql
  query getCollectionsWithFeaturedImage($first: Int!, $country: CountryCode, $language: LanguageCode) @inContext(country: $country, language: $language) {
    collections(first: $first) {
      edges {
        node {
          ...CollectionFields
          products(first: 1) {
            edges {
              node {
                id
                featuredImage {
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
`,
  [COLLECTION_FIELDS_FRAGMENT],
);

export async function fetchCollection({
  handle,
  locale = shopConfig.localization,
}: {
  handle: string;
  locale?: CommerceLocale;
}): Promise<Collection | undefined> {
  const response = await storefront.request(GET_COLLECTION_QUERY, {
    locale,
    variables: { handle },
  });
  assertStorefrontOk(response, "getCollection");
  const { data } = response;

  if (!data.collection) return undefined;
  return transformShopifyCollection(data.collection);
}

export async function fetchCollections({
  limit = 250,
  locale = shopConfig.localization,
}: {
  limit?: number;
  locale?: CommerceLocale;
} = {}): Promise<Collection[]> {
  const response = await storefront.request(GET_COLLECTIONS_QUERY, {
    locale,
    variables: { first: limit },
  });
  assertStorefrontOk(response, "getCollections");

  return transformShopifyCollections(flattenConnection(response.data.collections));
}

export async function fetchCollectionsListing({
  limit = 250,
  locale = shopConfig.localization,
}: {
  limit?: number;
  locale?: CommerceLocale;
} = {}): Promise<CollectionWithThumbnail[]> {
  const response = await storefront.request(GET_COLLECTIONS_WITH_FEATURED_IMAGE_QUERY, {
    locale,
    variables: { first: limit },
  });
  assertStorefrontOk(response, "getCollectionsListing");
  const { data } = response;

  return flattenConnection(data.collections).map((node) => {
    const firstProduct = node.products.edges[0]?.node;
    const raw = node.image ?? firstProduct?.featuredImage ?? null;
    return {
      ...transformShopifyCollection(node),
      thumbnail: raw
        ? {
            altText: raw.altText ?? node.title,
            height: raw.height ?? 0,
            url: raw.url,
            width: raw.width ?? 0,
          }
        : null,
      thumbnailProductId: firstProduct?.id ?? null,
    };
  });
}
