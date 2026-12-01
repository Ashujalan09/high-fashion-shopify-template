# Design I — order tracking and cancellation

Status: 23 November 2026. Maps the "Order tracking and cancelation" frames and the orders-list entry
point to the code. Source file: **"Lorem Ipsum Design I (Copy)"**, `All desings` page; the export is
the same one recorded in [`DESIGN-I-CHECKOUT-JOURNEY.md`](./DESIGN-I-CHECKOUT-JOURNEY.md).

## 1. Scope

| Surface               | Frames                                                                     | Route                                   |
| --------------------- | -------------------------------------------------------------------------- | --------------------------------------- |
| Public track form     | `55:161`, `55:312`, `55:239`, `55:390`                                     | `/track`                                |
| Member order tracking | `55:463`, `55:686`, `55:909`, `55:1132` (+ mobile pair)                    | `/account/orders/[id]`                  |
| Cancellation modals   | `55:1355`, `55:1578` (+ mobile pair); guest `55:1801`, `55:1917` not built | `components/orders/cancel-order-dialog` |
| Orders list and empty | `67:16186`, `67:16241`, `67:16289`, `67:16318`                             | `/account/orders`                       |

The Overview hub, Account Balance, invoices, addresses and profile screens are built separately.
Self-serve returns are built in their own flow; the tracker links to them. This pass owns
`app/(orders)/layout.tsx` (brand bar, cart overlay) and the account rail that those screens render
inside.

## 2. Route and chrome

- `app/(orders)/layout.tsx` owns the 60px brand bar and the cart overlay for post-purchase and
  account surfaces.
- The authenticated account pages live in `(orders)/account` and render without the storefront
  navigation or footer. Their URLs are unchanged.
- `/account/orders/[id]` sits outside the account layout so tracking can use the designed 848 + 592
  split with no rail.
- The account rail is 288px with a 1px black rule, 40px padding and the designed active black block.
  It links only to pages that exist: Overview, My orders, Account Balance, Invoices & notes, Saved
  addresses, Profile details, Private wishlist, Sign out.
- The mobile account header keeps the designed `My account / <page> / Account menu` disclosure.

## 3. State model

`lib/orders/index.ts` derives one of five stages from Customer Account API order data:

| Stage        | Evidence                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------ |
| `processing` | No fulfillment, order not cancelled                                                                          |
| `packed`     | A fulfillment exists and none carries tracking or a dispatch event                                           |
| `dispatched` | Any fulfillment carries tracking, a dispatch-status `latestShipmentStatus`, or a dispatch-status event       |
| `delivered`  | Every fulfillment is delivered by event or `latestShipmentStatus`, and the fulfillment list is not truncated |
| `cancelled`  | `cancelledAt` is set                                                                                         |

The stepper marks step 2 current for processing and packed, step 3 for dispatched, and all four
complete for delivered. There is no designed frame with step 3 current; the dispatched page reuses
the tracking shell and copy.

`getOrderCancellation` reads `requestedEditInformation.hasEditableLineItems` and
`requestedOrderEdits`. A `REQUESTED` edit hides the cancel button and shows the pending notice; a
`DECLINED` edit shows the declined notice. Shopify supplies editability and past requests, and the
page additionally hides cancellation once the order is locked for dispatch. The 24-hour cut-off
only selects the card refund destination.

## 4. Cancellation transport

The Customer Account API has no `orderCancel`. It does expose `orderRequestEdit`, which accepts
`lineItems.removals` for unfulfilled items and returns a `RequestedOrderEdit` with status `REQUESTED`.
The storefront submits that request; a merchant resolves it in Shopify. Instant cancellation and
refunds remain an Admin API concern.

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
- The orders-list filter is omitted. The Customer Account orders query takes no search argument; the
  deleted filter was client-side over one page, so a dead select is worse than no filter.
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
  12/16.8. Controls are 48px, not 47px. The design's 2px list CTA radius normalizes to the 4px
  `rounded-control` primitive.
- The modal keeps the frame geometry (560px, 4px radius, 1px black border, 35% overlay) and the
  system's `shadow-modal` elevation. No other shadow is used.

## 8. Verification

- `pnpm typecheck`, `pnpm lint` and `pnpm build` pass.
- Browser checks cover `/track` at 1440 and 390 in default and unavailable states, every tracking
  stage, both cancellation states, the orders list and the account shell at both widths.
- Live store checks: `/account/orders` and `/account/orders/[id]` render a dispatched order with its
  stepper, tracking details, address, items and totals; a free order renders `No payment recorded`
  with `Paid ₹0.00`; a requested return is listed on every stage; a delivered order offers Request
  return. A cancellation request replaced the control with the pending notice and landed back on the
  order page after a forced token refresh.
- The live API rejects `Order.lineItemsSummary` and `Order.latestFulfillmentDeliveryDate` with a 400
  even though the installed schema declares them, so the count and date come from line items and
  fulfillment events. Next passes a dynamic `[id]` percent-encoded, so the GID is decoded first.
- Gift card, store credit, discount-only and mixed funding are schema-verified and typechecked but
  not live-tested: Shopify blocks the `Order` and `FulfillmentEvent` objects until the app is
  approved for protected customer data, and the store has no checkout shipping zone.
