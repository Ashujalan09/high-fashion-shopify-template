import { collectionDisplayTitle } from "@/lib/collections";
import type { Collection } from "@/lib/collections/types";
import type { ShopifyCollection } from "@/lib/shopify/transforms/collection/types";

export function transformShopifyCollection(collection: ShopifyCollection): Collection {
  const title = collectionDisplayTitle(collection.handle, collection.title);
  return {
    handle: collection.handle,
    id: collection.id,
    title,
    description: collection.description,
    image: collection.image
      ? {
          url: collection.image.url,
          altText: collection.image.altText ?? title,
          width: collection.image.width ?? 0,
          height: collection.image.height ?? 0,
        }
      : null,
    path: `/collections/${collection.handle}`,
    updatedAt: collection.updatedAt,
    seo: {
      title: title === collection.title ? collection.seo.title || title : title,
      description: collection.seo.description || collection.description,
    },
  };
}

export function transformShopifyCollections(collections: ShopifyCollection[]): Collection[] {
  return collections.map(transformShopifyCollection);
}
