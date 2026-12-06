import { gql } from "@shopify/hydrogen";

// Hydrogen's default fragment omits `updatedAt`, which its own useCartAnalytics requires, the selling plan name, and the availability fields the bag needs.
export const CART_FRAGMENT = gql(/* GraphQL */ `
  fragment CartFragment on Cart {
    updatedAt
    lines(first: 250) {
      nodes {
        ... on CartLine {
          instructions {
            canRemove
            canUpdateQuantity
          }
        }
        merchandise {
          ... on ProductVariant {
            quantityAvailable
          }
        }
        sellingPlanAllocation {
          sellingPlan {
            name
          }
        }
      }
    }
  }
`);
