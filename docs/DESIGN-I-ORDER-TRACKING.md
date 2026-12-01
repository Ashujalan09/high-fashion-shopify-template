# Design I — order tracking and cancellation

Status: 2 December 2026. Maps the "Order tracking and cancelation" frames to the code. Source file:
**"Lorem Ipsum Design I (Copy)"**, `All desings` page; the export is the same one recorded in
[`DESIGN-I-CHECKOUT-JOURNEY.md`](./DESIGN-I-CHECKOUT-JOURNEY.md).

## 1. Scope

| Surface               | Frames                                                                     | Route                                   |
| --------------------- | -------------------------------------------------------------------------- | --------------------------------------- |
| Public track form     | `55:161`, `55:312`, `55:239`, `55:390`                                     | `/track`                                |
| Member order tracking | `55:463`, `55:686`, `55:909`, `55:1132` (+ mobile pair)                    | `/account/orders/[id]`                  |
| Cancellation modals   | `55:1355`, `55:1578` (+ mobile pair); guest `55:1801`, `55:1917` not built | `components/orders/cancel-order-dialog` |

The Overview hub, Account Balance, invoices, addresses and profile screens are unchanged. The
existing orders list keeps its layout and filter; its order action now opens the tracking page. Self-
serve returns are built in their own flow; the tracker links to them.

## 2. Route and chrome

- The account pages keep the storefront layout: navigation, footer, cart overlay and the existing
  account rail are unchanged.
- `/account/orders/[id]` sits outside the authenticated account layout so tracking can use the
  designed 848 + 592 split with no rail, while still rendering inside the storefront layout. The page
  gates its own request with `requireCustomerSession()`.
- `/track` renders inside the storefront layout as a public, `noindex` page.
- A dynamic segment arrives percent-encoded; the page decodes the Shopify GID before querying.

## 3. State model

`lib/orders/index.ts` derives one of five stages from Customer Account API order data:

| Stage        | Evidence                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------ |
| `processing` | No active fulfillment, order not cancelled                                                                   |
| `packed`     | A fulfillment exists and none carries tracking or a dispatch event                                           |
| `dispatched` | Any fulfillment carries tracking, a dispatch-status `latestShipmentStatus`, or a dispatch-status event       |
| `delivered`  | Every fulfillment is delivered by event or `latestShipmentStatus`, and the fulfillment list is not truncated |
| `cancelled`  | `cancelledAt` is set, or a cancellation request is `RESOLVED`                                                |

Fulfillments in `CANCELLED`, `ERROR` or `FAILURE` do not count as active. The stepper marks step 2
current for processing and packed, step 3 for dispatched, and all four complete for delivered. There
is no designed frame with step 3 current; the dispatched page reuses the tracking shell and copy.

`getOrderCancellation` reads `requestedEditInformation.hasEditableLineItems` and
`requestedOrderEdits`. A `REQUESTED` edit hides the cancel button and shows the pending notice; a
`DECLINED` edit shows the declined notice; a `RESOLVED` edit is treated as cancelled and shows the
approved/refunded state instead of re-offering cancellation. Shopify supplies editability and past
requests, and the page additionally hides cancellation once the order is locked for dispatch. The
24-hour cut-off only selects the card refund destination.

## 4. Cancellation transport

The Customer Account API has no `orderCancel`. It does expose `orderRequestEdit`, which accepts
`lineItems.removals` for unfulfilled items and returns a `RequestedOrderEdit` with status `REQUESTED`.
The storefront submits that request; a merchant resolves it in Shopify. Instant cancellation and
refunds remain an Admin API concern. A resolved request may archive the order without setting
`cancelledAt`, so the tracking page reads the `RESOLVED` edit and the refund trail: it shows the
approved state, the amount actually refunded and no stepper, and the list shows `Cancelled` with the
refunded amount.

So the modal is a request, not an instant cancel:

- the button label follows the funding source (`Refund to Card`, `Refund to Gift Card`, `Wallet
  Credit`, or plain `Request Cancellation`);
- the copy states the refund destination and whether a refund is due;
- the success state is `Cancellation requested`;
- the order page then shows the pending notice from `requestedOrderEdits`.

The guest OTP path (`55:1801`, `55:1917`) is not built. It belongs to a public lookup result, and
public lookup is not available. Do not route a signed-in member through an OTP they do not need, and
do not build an OTP screen that cannot send a code.

## 5. Payment trail

The tracking summary renders the funding trail Shopify records, not just the total:
`discountApplications`, successful capture and sale `transactions`, `refunds`, and
`paymentInformation.totalPaidAmount` / `totalOutstandingAmount`. Rows appear for discounts,
payments (card, gift card, store credit, manual, cash on delivery) and refunds; `Paid` always
renders and `Outstanding` renders only when nonzero. A zero-total order with no discount or
transaction says `No payment recorded for this order.` rather than hiding the section.

The cancellation refund destination follows the same trail:

- card or installments: original card within 24 hours, Account Balance wallet after;
- gift card: the gift card, identified by its last four digits;
- store credit: Account Balance wallet;
- manual, bank, cash on delivery or other custom types: the original payment method, confirmed by
  the team;
- mixed funding: each part follows its own rule;
- authorized but not captured: the authorization is released and no refund is issued;
- outstanding balance: no payment captured, so cancelling removes the amount due;
- fully covered by a discount, or a zero-total order with no transaction: no refund is due.

A row with no transaction is still a trail entry: Shopify reports `financialStatus: PAID` and
`paymentStatus: PAID` with a zero paid amount. Gift card, store credit, discount-only and mixed
funding cannot be created through the app's current Admin scopes, and Shopify blocks the
`Order` and `FulfillmentEvent` objects until the app is approved for protected customer data, so
those branches are schema-verified and typechecked but not live-tested.

## 6. Gated capabilities

`ORDER_CAPABILITIES` in `lib/orders/index.ts` is the capability register:

| Capability      | State         |
| --------------- | ------------- |
| `cancellation`  | `available`   |
| `addressChange` | `unavailable` |
| `invoices`      | `unavailable` |
| `lookup`        | `unavailable` |
| `returns`       | `available`   |

A capability flips only when its transport exists. The track form reads `lookup`; every other
control is either built or absent, so the UI never renders a control that cannot complete.

## 7. Deliberate deviations

- The public form's valid submit shows `Order lookup is unavailable`, not a fabricated mismatch. The
  designed mismatch alert would claim a lookup that did not run.
- The two delivered frames split into one return panel driven by `returnInformation` and `returns`.
  `Return window open` offers `Request Return` while `returnableLineItemCount` is nonzero; a
  `RETURN_WINDOW_EXPIRED` reason renders `Return window closed` with the disabled
  `Request Return — Unavailable` and `Contact Support`. Existing returns are listed above either
  state with a View return link, and the other non-returnable reasons reuse the `lib/returns`
  messages. The policy link is the storefront's `/pages/returns-exchanges`. Shopify exposes
  returnable line items, not a return-window end date.
- The pre-delivery frame's `Estimated dispatch` line has no source: the Customer Account API rejects
  a delivery-date field and the promise is merchant-owned. The box keeps the tracking copy and
  Refresh Status, and a courier line appears once a fulfillment carries one.
- Type roles replace the export's raw line heights: 18/23 for 18/25.2, 14/18 for 14/19.6, 12/16 for
  12/16.8. Controls are 48px, not 47px.
- The modal keeps the frame geometry (560px, 4px radius, 1px black border, 35% overlay) and the
  system's `shadow-modal` elevation. No other shadow is used.

## 8. Verification

- `pnpm typecheck`, `pnpm lint` and `pnpm build` pass on this branch.
- Live cancellation loop on the dev store: a request submitted from `/account/orders/[id]` appeared
  in the admin as "Your customer requested cancellation of 1 item". Approving it with `Remove items`
  and a ₹6,800 refund (item and shipping) resolved the edit, archived the order and left
  `cancelledAt` empty; the storefront then showed `Your cancellation was approved`, `Refunded
  ₹6,800`, the refund in the payment trail and no stepper. Declining a second request showed
  `Cancellation request declined` and removed the cancel control.
- Browser and live-store checks are still run against this branch before merge: `/track` at 1440 and
  390 in default and unavailable states, every tracking stage and the order page at both widths.
- The live API rejects `Order.lineItemsSummary`, `Order.latestFulfillmentDeliveryDate` and
  `OrderTransaction.paymentDetails` with a 400 even though the installed schema declares them, so the
  count and date come from line items and fulfillment events, and the payment trail names the method
  type without the card brand or last four digits. Next passes a dynamic `[id]` percent-encoded, so
  the GID is decoded first.
- Gift card, store credit, discount-only and mixed funding are schema-verified and typechecked but
  not live-tested: Shopify blocks the `Order` and `FulfillmentEvent` objects until the app is
  approved for protected customer data, and the store has no checkout shipping zone.
