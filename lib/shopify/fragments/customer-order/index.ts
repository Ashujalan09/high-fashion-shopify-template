import { gql } from "@shopify/hydrogen/customer-account";

import { ADDRESS_FRAGMENT } from "@/lib/shopify/fragments/customer-address";
import { RETURN_SUMMARY_FRAGMENT } from "@/lib/shopify/fragments/customer-return";

export const ORDER_SUMMARY_FRAGMENT = gql(`#graphql
  fragment OrderSummaryFields on Order {
    cancelledAt
    financialStatus
    fulfillmentStatus
    id
    name
    number
    previewLineItems: lineItems(first: 10) {
      nodes {
        quantity
        title
        variantTitle
      }
    }
    processedAt
    requestedOrderEdits(first: 10) {
      nodes {
        id
        status
      }
    }
    returns(first: 5) {
      nodes {
        createdAt
        id
        name
        returnLineItemsCount {
          count
        }
        status
      }
    }
    statusPageUrl
    totalPrice {
      amount
      currencyCode
    }
    totalRefunded {
      amount
      currencyCode
    }
  }
`);

export const ORDER_FRAGMENT = gql(
  `#graphql
  fragment OrderFields on Order {
    ...OrderSummaryFields
    cancelReason
    discountApplications(first: 10) {
      nodes {
        __typename
        value {
          __typename
          ... on MoneyV2 {
            amount
            currencyCode
          }
          ... on PricingPercentageValue {
            percentage
          }
        }
        ... on DiscountCodeApplication {
          code
        }
        ... on AutomaticDiscountApplication {
          title
        }
        ... on ManualDiscountApplication {
          description
          title
        }
        ... on ScriptDiscountApplication {
          title
        }
      }
    }
    fulfillments(first: 10) {
      nodes {
        createdAt
        latestShipmentStatus
        status
        trackingInformation {
          company
          number
          url
        }
        events(first: 50, sortKey: HAPPENED_AT) {
          nodes {
            happenedAt
            status
          }
        }
      }
      pageInfo {
        hasNextPage
      }
    }
    lineItems(first: 50) {
      nodes {
        id
        image {
          altText
          height
          url
          width
        }
        productId
        quantity
        title
        totalPrice {
          amount
          currencyCode
        }
        variantId
        variantOptions {
          name
          value
        }
        variantTitle
      }
    }
    paymentInformation {
      paymentStatus
      totalOutstandingAmount {
        amount
        currencyCode
      }
      totalPaidAmount {
        amount
        currencyCode
      }
    }
    refunds {
      createdAt
      id
      totalRefunded {
        amount
        currencyCode
      }
    }
    requestedEditInformation {
      editableLineItems(first: 50) {
        nodes {
          lineItem {
            id
          }
          quantity
        }
      }
      hasEditableLineItems
    }
    returnInformation {
      nonReturnableSummary {
        nonReturnableReasons
      }
      returnableLineItems(first: 50) {
        nodes {
          lineItem {
            id
          }
          quantity
        }
      }
    }
    returns(first: 10) {
      nodes {
        ...ReturnSummaryFields
      }
    }
    shippingAddress {
      ...AddressFields
    }
    subtotal {
      amount
      currencyCode
    }
    totalShipping {
      amount
      currencyCode
    }
    totalTax {
      amount
      currencyCode
    }
    transactions {
      createdAt
      giftCardDetails {
        last4
      }
      id
      kind
      status
      transactionAmount {
        presentmentMoney {
          amount
          currencyCode
        }
      }
      type
    }
  }
`,
  [ADDRESS_FRAGMENT, ORDER_SUMMARY_FRAGMENT, RETURN_SUMMARY_FRAGMENT],
);
