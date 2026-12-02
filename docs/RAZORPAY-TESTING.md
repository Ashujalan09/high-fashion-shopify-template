# Razorpay test checkout

How to place a paid test order on the dev store and confirm the bag clears. The store uses
**Razorpay Secure test mode**; no live keys or real cards are involved.

Source: [Razorpay test cards](https://razorpay.com/docs/payments/payment-methods/cards/test-cards/).
The paid-marker and snapshot contract behind the bag clearing is in
[`PAID-CART-CLEARING.md`](./PAID-CART-CLEARING.md).

## Full user journey

1. The shopper adds an item and opens `/cart`.
2. **Checkout** writes the checkout snapshot and redirects to Shopify.
3. Shopify owns the address, shipping method, payment method and confirmation. With this store, the
   payment method is **Razorpay Secure**.
4. A successful payment sends Shopify's `orders/paid` webhook. The app records the paid cart token.
5. On the next storefront request, the bought lines leave the bag. Anything added after checkout
   stays.
6. A failed or cancelled payment sends no paid marker, so the bag stays intact.

The detailed test procedure is below. The full marker/snapshot design and operations are in
[`PAID-CART-CLEARING.md`](./PAID-CART-CLEARING.md).

## Test mode rules

- Test cards work in **test mode only**. No money moves.
- Use any **future expiry date** and any **random CVV**.
- Test mode can show a mock bank page with **Success** and **Failure** buttons.
- OTP: any **4–10 digits** succeeds; fewer than 4 fails.
- Never use a live card, live keys or a production Razorpay account for this.

## Test cards (India)

| Network    | Card number           | Type              |
| ---------- | --------------------- | ----------------- |
| Visa       | `4100 2800 0000 1007` | Debit, consumer   |
| Mastercard | `5555 5100 0008 1006` | Credit, business  |
| Mastercard | `5180 2872 0009 1001` | Prepaid, consumer |
| RuPay      | `6527 6589 0000 1005` | Credit, consumer  |
| Diners     | `3608 280009 1007`    | Credit, consumer  |
| Amex       | `3402 560004 01007`   | Credit, consumer  |

### Failure scenarios

Use these to test the failed-payment path. Choose **Failure** on the mock page when the card asks
for a success/failure decision.

| Error                    | Card number           |
| ------------------------ | --------------------- |
| Insufficient funds       | `4100 2800 0008 0001` |
| Payment cancelled        | `4100 2800 0007 0002` |
| Card declined            | `4100 2800 0006 0003` |
| Card disabled for online | `4100 2800 0003 0006` |
| Invalid card number      | `4100 2800 0001 0008` |
| Authentication failed    | `4100 2800 0000 0009` |
| Gateway technical error  | `4100 2800 0002 0007` |

The full list is in the Razorpay documentation linked above.

## Deployed storefront

1. Add a product to the bag on the deployed storefront.
2. Open `/cart` and click **Checkout**.
3. If the Shopify dev store's Online Store password gate appears, enter the password from
   **Shopify admin → Online Store → Preferences**. Do not commit that password.
4. If the password redirect sends the browser to `/account/orders`, reopen the cart's Shopify
   checkout URL once the password cookie is set. The second visit reaches checkout.
5. Complete the shipping address with a test address and choose a shipping method.
6. Under payment, keep **Razorpay Secure** selected and click **Pay now**.
7. On Razorpay, choose **Cards**, enter a test card, a future expiry and a random CVV.
8. If Razorpay asks to save the card, choose **Maybe later** (or **Yes, secure my card** and enter
   the OTP). For a card OTP, use any 4–10 digits.
9. Complete the payment and wait for the Shopify order status page.

## Verify

- **Shopify admin → Orders:** the order appears with the expected total. Refund or cancel the test
  order after verification.
- **Webhook delivery:** the `orders/paid` subscription must return `200`.
- **Bag:** return to the storefront in the same browser. The bag should be empty and the `cart`
  cookie should be gone.
- **Failed payment:** repeat with an error card. The order should not be paid and the bag must stay
  intact.

If the bag does not clear:

1. Confirm the delivery returned `200`, not `401`, `404` or `500`.
2. Compare the delivery's `cart_token` with the browser `cart` cookie token after stripping
   `gid://shopify/Cart/` and `?key=`.
3. Check that a checkout snapshot exists for the cart token. A paid cart with no snapshot is left
   intact by design.

## Automation notes

- Razorpay renders the payment form in a **cross-origin iframe**; target the frame, not the top page.
- The card fields are `card.number`, `card.expiry`, `card.cvv`. The OTP is six inputs named
  `otp|0` … `otp|5` plus a hidden `otp`.
- Repeated automated attempts can trigger **hCaptcha**. Use the visible browser or hand the payment
  step to a person; do not retry-loop a blocked challenge.
- After the password gate, the first redirect can land on `/account/orders`. Re-navigating to the
  original cart checkout URL with the password cookie set reaches the checkout.

## Local tunnel (optional)

To test the local app instead of the deployed site:

1. Start the worktree app with the **real** Shopify app client secret as `SHOPIFY_WEBHOOK_SECRET`
   (Shopify signs `orders/paid` with it) and `NEXT_PUBLIC_SITE_URL` set to the tunnel URL.
2. Expose the app with `ngrok http 3111`.
3. Point the `ORDERS_PAID` webhook at `https://<tunnel>/api/webhooks/shopify`.
4. Complete the checkout through the tunnel URL.
5. Restore the webhook to `https://high-fashion-shopify-template.vercel.app/api/webhooks/shopify`
   and stop the tunnel.

`UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` must be present; the local app uses the same
marker store as production.

## Cleanup

- Restore the `ORDERS_PAID` callback URL if it was changed.
- Refund or cancel the test order in Shopify admin.
- Stop any ngrok tunnel and local dev server.
- Do not commit `.env.local`, the store password, Razorpay keys or the Upstash token.
