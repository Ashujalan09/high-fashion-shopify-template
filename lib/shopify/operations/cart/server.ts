import { gql, type StorefrontClient } from "@shopify/hydrogen";

import type { CommerceLocale } from "@/lib/config/types";

const GET_CART_LINES_QUERY = gql(/* GraphQL */ `
  query getCartLines($id: ID!) {
    cart(id: $id) {
      lines(first: 250) {
        nodes {
          id
          quantity
        }
      }
    }
  }
`);

const CART_LINES_UPDATE_MUTATION = gql(/* GraphQL */ `
  mutation updateCartLineQuantity($cartId: ID!, $lineId: ID!, $quantity: Int!) {
    cartLinesUpdate(cartId: $cartId, lines: [{ id: $lineId, quantity: $quantity }]) {
      cart {
        id
      }
      userErrors {
        field
        message
      }
    }
  }
`);

const CART_LINES_REMOVE_MUTATION = gql(/* GraphQL */ `
  mutation removeCartLines($cartId: ID!, $lineIds: [ID!]!) {
    cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
      cart {
        id
      }
      userErrors {
        field
        message
      }
    }
  }
`);

const GET_CART_BUYER_IDENTITY_QUERY = gql(/* GraphQL */ `
  query getCartBuyerIdentity($id: ID!) {
    cart(id: $id) {
      buyerIdentity {
        countryCode
      }
    }
  }
`);

const CART_BUYER_IDENTITY_UPDATE_MUTATION = gql(/* GraphQL */ `
  mutation cartBuyerIdentityUpdate($cartId: ID!, $buyerIdentity: CartBuyerIdentityInput!) {
    cartBuyerIdentityUpdate(cartId: $cartId, buyerIdentity: $buyerIdentity) {
      userErrors {
        field
        message
      }
    }
  }
`);

export async function fetchCartBuyerIdentity(
  storefrontClient: StorefrontClient,
  cartId: string,
): Promise<{ countryCode: CommerceLocale["country"] | null } | undefined> {
  const { data, errors } = await storefrontClient.graphql(GET_CART_BUYER_IDENTITY_QUERY, {
    variables: { id: cartId },
  });
  if (errors?.length) return undefined;
  return data?.cart?.buyerIdentity ?? undefined;
}

// `null` means Shopify no longer returns the cart; an error throws so callers can fail safe.
export async function fetchCartLines(
  storefrontClient: StorefrontClient,
  cartId: string,
): Promise<{ id: string; quantity: number }[] | null> {
  const { data, errors } = await storefrontClient.graphql(GET_CART_LINES_QUERY, {
    variables: { id: cartId },
  });
  if (errors?.length) throw new Error(errors[0].message);
  if (!data?.cart) return null;
  return data.cart.lines.nodes.map((line) => ({ id: line.id, quantity: line.quantity }));
}

export async function removeCartLines(
  storefrontClient: StorefrontClient,
  cartId: string,
  lineIds: string[],
): Promise<string | undefined> {
  if (lineIds.length === 0) return undefined;

  const { data, errors } = await storefrontClient.graphql(CART_LINES_REMOVE_MUTATION, {
    variables: { cartId, lineIds },
  });
  return errors?.[0]?.message ?? (data?.cartLinesRemove?.userErrors ?? [])[0]?.message;
}

export async function updateCartLineQuantity(
  storefrontClient: StorefrontClient,
  cartId: string,
  lineId: string,
  quantity: number,
): Promise<string | undefined> {
  const { data, errors } = await storefrontClient.graphql(CART_LINES_UPDATE_MUTATION, {
    variables: { cartId, lineId, quantity },
  });
  return errors?.[0]?.message ?? (data?.cartLinesUpdate?.userErrors ?? [])[0]?.message;
}

export async function updateCartBuyerIdentity(
  storefrontClient: StorefrontClient,
  cartId: string,
  countryCode: CommerceLocale["country"],
): Promise<string | undefined> {
  const { data, errors } = await storefrontClient.graphql(CART_BUYER_IDENTITY_UPDATE_MUTATION, {
    variables: { buyerIdentity: { countryCode }, cartId },
  });
  return errors?.[0]?.message ?? data?.cartBuyerIdentityUpdate?.userErrors[0]?.message;
}
