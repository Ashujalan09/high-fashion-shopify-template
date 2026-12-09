import { gql } from "@shopify/hydrogen";
import { cacheLife, cacheTag } from "next/cache";

import { shopConfig } from "@/lib/config";
import type { CommerceLocale } from "@/lib/config/types";
import { type SupportWhatsApp, toSupportWhatsApp } from "@/lib/contact";
import { assertStorefrontOk, withFallback } from "@/lib/shopify/errors/server";
import { storefront } from "@/lib/shopify/storefront/server";

const GET_SUPPORT_WHATSAPP_QUERY = gql(`#graphql
  query getSupportWhatsApp($country: CountryCode, $language: LanguageCode) @inContext(country: $country, language: $language) {
    shop {
      metafield(namespace: "custom", key: "support_whatsapp") {
        value
      }
    }
  }
`);

const CONTACT_QUERY_TIMEOUT_MS = 2500;

export async function getSupportWhatsApp(
  params: { locale?: CommerceLocale } = {},
): Promise<SupportWhatsApp | undefined> {
  "use cache: remote";
  cacheLife("hours");
  cacheTag("shop-contact");

  return withFallback(
    (async () => {
      const response = await storefront.request(GET_SUPPORT_WHATSAPP_QUERY, {
        locale: params.locale ?? shopConfig.localization,
        signal: AbortSignal.timeout(CONTACT_QUERY_TIMEOUT_MS),
      });
      assertStorefrontOk(response, "getSupportWhatsApp");

      return toSupportWhatsApp(response.data.shop.metafield?.value);
    })(),
    undefined,
  );
}
