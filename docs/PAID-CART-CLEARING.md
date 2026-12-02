# Paid-cart clearing

How the storefront removes bought items after a completed checkout, what Upstash stores, and how to
operate it. For the end-to-end payment journey, see [`RAZORPAY-TESTING.md`](./RAZORPAY-TESTING.md).

## Why this exists

Shopify creates the order from the cart, but a completed cart is not guaranteed to disappear from
the Storefront API. External payment providers, including Razorpay Secure, have historically left
the cart queryable with its lines. The `Cart` object has no `completed` field, so a cart that still
returns lines is indistinguishable from an active cart. The browser return is not a signal either:
a failed or cancelled payment also returns to the storefront.

The app therefore needs a shared record that the cart was paid. A webhook cannot set or clear a
browser cookie, and serverless instances do not share memory, so the record lives in Upstash Redis.

## Flow

```
Bag → Checkout
  prepareCheckoutAction writes the snapshot:
    cart:checkout:<token> = { lines: [{ id, quantity }], startedAt }

Shopify checkout / Razorpay
  payment succeeds → Shopify sends orders/paid
    webhook writes cart:paid:<token> = { orderId, paidAt }
  payment fails / abandoned → no marker

Next storefront request
  proxy reads the cart cookie, looks up cart:paid:<token>
    no marker → render the cart normally
    marker + no snapshot → leave the cart intact (fail closed)
    marker + all current lines/quantities were in the snapshot
      → expire the cart cookie and strip it from the forwarded request
    marker + lines/quantities added after checkout
      → remove only the bought lines and reduce only the bought quantities
```

A bfcache-restored tab after checkout reloads once, so the old in-memory cart cannot reappear.

## Code map

| File                                    | Responsibility                                                                                   |
| --------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `lib/cart/action.ts`                    | `prepareCheckoutAction` writes the line-and-quantity snapshot before returning the checkout URL. |
| `lib/cart/paid/index.ts`                | Cart-token normalization, marker types, 14-day TTL.                                              |
| `lib/cart/paid/server.ts`               | Upstash REST read/write, dev-memory fallback, marker and snapshot accessors.                     |
| `app/api/webhooks/shopify/route.ts`     | Verifies the HMAC and handles `orders/paid`.                                                     |
| `proxy.ts`                              | Reads the marker, reconciles the current cart, expires or strips the cookie.                     |
| `lib/shopify/operations/cart/server.ts` | Fetches current line IDs/quantities and removes or reduces bought lines.                         |
| `lib/cart/client.ts`                    | Marks checkout started and reloads a bfcache return.                                             |

## Upstash contract

Two keys per cart, both expiring after 14 days:

```
cart:checkout:<token>  →  { "lines": [{ "id": "gid://shopify/CartLine/…", "quantity": 1 }], "startedAt": "…" }
cart:paid:<token>      →  { "orderId": "…", "paidAt": "…" }
```

- `<token>` is the cart token from the `cart` cookie or `orders/paid.cart_token`, with
  `gid://shopify/Cart/` and any `?key=…` suffix removed.
- Only line IDs, quantities, the order ID and timestamps are stored. No customer data, addresses,
  payment data or cart prices.
- Keys are created on demand. There are no tables, migrations or cleanup jobs; TTL removes them.

## Configuration

### Production

Set the following in Vercel for Production and, if previews are tested, Preview:

```env
UPSTASH_REDIS_REST_URL="https://<database>.upstash.io"
UPSTASH_REDIS_REST_TOKEN="<read-write REST token>"
```

Create the database through Vercel's **Upstash for Redis** integration or directly in Upstash.
Choose the region closest to the Vercel functions; this project runs in `iad1`, so use
`us-east-1`. The integration may inject `KV_REST_API_URL` / `KV_REST_API_TOKEN`; copy those values
into the `UPSTASH_*` names or add a fallback in `lib/cart/paid/server.ts`.

Redeploy after adding the variables. Vercel only applies environment changes to new deployments.

Cost: the free tier is 500,000 commands/month and 250 MB. The flow uses one read per request that
carries a cart cookie, plus two writes per checkout. Beyond the free tier, pay-as-you-go is $0.20
per 100,000 commands. If the read volume becomes material, gate the lookup behind a short-lived
`checkout_pending` cookie so only post-checkout traffic reads Redis.

### Local development

Add the same two variables to `.env.local`. Without them, development uses a process-global map so
the webhook, proxy and server action can share state in one `next dev` process. That fallback is not
used in production: `writeValue` throws when Upstash is missing, the webhook returns `500`, and
Shopify retries. Reads fail soft so a Redis outage cannot take down the storefront.

### Shopify webhook

- `orders/paid` is the only order topic handled. `orders/create` is not used because it can fire
  with payment pending.
- The app needs `write_webhooks` to register the subscription and `read_orders` (plus protected
  customer data approval where Shopify requires it) for the payload.
- `SHOPIFY_WEBHOOK_SECRET` must be the secret Shopify signs with — the app client secret for
  app-created subscriptions. A signed probe should return `200`.

```bash
pnpm webhooks:register --dry-run --url=https://<domain>/api/webhooks/shopify
pnpm webhooks:register --url=https://<domain>/api/webhooks/shopify
```

The script treats the `accessScopes` preflight as advisory because Shopify's list can lag behind a
granted scope; it attempts creation and reports the API error.

## Operations

| Log message                                            | Meaning                                                   | Action                                                       |
| ------------------------------------------------------ | --------------------------------------------------------- | ------------------------------------------------------------ |
| `Could not record the paid cart`                       | Webhook could not write to Upstash                        | Check `UPSTASH_*`, Redis health; Shopify retries             |
| `Paid cart could not be read; leaving it intact`       | Storefront API read failed during reconciliation          | Safe failure; inspect Shopify/API health                     |
| `Paid cart could not be reduced to its unbought lines` | Completed cart rejected a removal, or the mutation failed | Bag is left intact; check the order and cart                 |
| Checkout snapshot failed                               | Snapshot write failed; checkout continued                 | Check Upstash; a paid cart without a snapshot is left intact |

- A paid cart with no snapshot is intentionally left intact. This covers checkouts started before
  the feature was deployed and failed snapshot writes.
- The webhook is idempotent: rewriting the same paid marker is harmless. Shopify retries are safe.
- No manual cleanup is needed. Keys expire after 14 days, matching the cart cookie.

## Testing

- `pnpm test:cart` runs real Storefront carts against the real store, the real Upstash database and
  a locally signed `orders/paid`. It covers a cleared paid cart, a line added after checkout, an
  unpaid cart, a different cart and the bfcache reload. The quantity case skips when no variant has
  two units available.
- The test suite does not complete a real Razorpay payment. Use
  [`RAZORPAY-TESTING.md`](./RAZORPAY-TESTING.md) for the gateway journey.
- To verify a deployment without a payment, create a real cart, click Checkout (which writes the
  snapshot), send a signed `orders/paid` to the deployment, then reload `/cart`. The bag should be
  empty and the `cart` cookie gone.

## Security

- The Upstash token and `SHOPIFY_WEBHOOK_SECRET` are server-only. Never use a `NEXT_PUBLIC_*` name
  or commit them.
- The webhook verifies the raw-body HMAC with a timing-safe compare.
- The paid marker is keyed by Shopify's unguessable cart token; the snapshot contains no PII.
- Never trust a browser redirect, URL parameter or client-provided “paid” flag.

## Alternatives considered

- **In-memory**: not shared across serverless instances; dev only.
- **Cookie only**: the webhook cannot write it, and a client-written paid flag is not authoritative.
- **Shopify cart metafield**: the webhook has the cart token but not the Storefront cart key, and a
  completed cart may reject mutations.
- **Admin API order lookup per request**: no new service, but adds a Shopify call, rate limits and
  `read_orders`/protected-data requirements to every cart-bearing request.

## Related

- [`PAYMENTS.md`](./PAYMENTS.md) — checkout architecture and payment security.
- [`RAZORPAY-TESTING.md`](./RAZORPAY-TESTING.md) — test cards and the paid checkout journey.
- [`CACHING.md`](./CACHING.md) — webhook registration and cache invalidation.
- [`VERCEL-DEPLOYMENT.md`](./VERCEL-DEPLOYMENT.md) — production environment and webhook runbook.
