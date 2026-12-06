# Shopping Cart / Bag — MVP UX fixes

Branch: `fix/shopping-cart-bag`  
PR: [#27](https://github.com/NachiketKandari/high-fashion-shopify-template/pull/27)  
Baseline: `https://high-fashion-shopify-template.vercel.app` (deployed on 2026-12-06)  
Branch proof: local Next.js on port `3113` against the same Shopify store  
Comparison product: Formal Joggers, Grey / S (and Grey / XS for the sold-out state)  
Viewports: 1440 × 900 and 390 × 844

Decision log: [`../../SHOPPING-CART-DECISIONS.md`](../../SHOPPING-CART-DECISIONS.md)

## Issue map

| Issue                                     | Commit               | Shopper-facing fix                                                                                                                                                                                                 | Before                                                                                                | After                                                                                                                        |
| ----------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| UX 055 — sold-out line disappears         | `cdc3f29`            | Shopify's zero-quantity line stays visible as an out-of-stock row with the lost size, choose-another-size, ask-about-item, save-to-wishlist, and remove actions. Checkout is disabled when nothing is purchasable. | `deployed/ux-055-057-empty-cart-despite-sold-out-line.png`                                            | `ux-055-out-of-stock-line-after.png`, `ux-055-out-of-stock-line-crop-after.png`, `ux-055-out-of-stock-mobile-crop-after.png` |
| UX 057 — empty recommendations rail       | `ee97aff`            | The rail uses Shopify recommendations for the first bag line, falls back to the in-stock catalog, and renders no section when no product is available.                                                             | `deployed/ux-057-058-059-060-062-cart-page-before.png`                                                | `ux-057-recommendations-after.png`                                                                                           |
| UX 058 — remove has no recovery           | `dcfe5d5`            | Removing a line shows an Undo notice that re-adds the same merchandise, quantity, selling plan, and attributes. Purchasable lines also get a wishlist action that saves before removing.                           | `deployed/ux-058-removed-without-undo-before.png`                                                     | `ux-058-undo-toast-crop-after.png`                                                                                           |
| UX 059 — unlabeled size and inline colour | `9930818`, `d6c764a` | The product name is clean and each line reads `Size: S · Colour: Grey`; option labels wrap as a unit.                                                                                                              | `deployed/ux-058-059-060-line-item-before.png`, `deployed/ux-058-059-060-line-item-mobile-before.png` | `ux-059-060-line-item-after.png`                                                                                             |
| UX 060 — cannot edit variant in the bag   | `80773c4`, `d6c764a` | Each line has an Edit action that opens size and colour controls, disables unavailable combinations, and updates the existing line in place.                                                                       | `deployed/ux-058-059-060-line-item-before.png`                                                        | `ux-060-variant-editor-after.png`, `ux-060-variant-editor-selected-after.png`, `ux-060-variant-editor-mobile-after.png`      |
| UX 062 — promo code below checkout        | `1530198`            | The promotional-code disclosure sits between the totals and the checkout button.                                                                                                                                   | `deployed/ux-062-promo-below-checkout-before.png`                                                     | `ux-062-promo-above-checkout-after.png`                                                                                      |
| UX 063 — cart/bag terminology             | `cc21bb9`            | Drawer title, empty state, warnings, page heading, and CTA all use Bag.                                                                                                                                            | `deployed/ux-063-drawer-terms-before.png`, `deployed/ux-063-drawer-mobile-before.png`                 | `ux-063-drawer-after.png`, `ux-063-drawer-mobile-after.png`                                                                  |

Open `compare.html` for the side-by-side pairs.

## Verification

- `pnpm lint` — passed (including the design drift gate).
- `pnpm typecheck` — passed.
- `pnpm build` — passed.
- Browser: add to bag, quantity bound at Shopify's `quantityAvailable`, sold-out state via the unreleased Grey / XS variant, inline variant update, undo, wishlist move, recommendation rail, promo order, empty bag, desktop drawer, and mobile drawer.
- The cart count, subtotal, total, discount state, checkout URL, variant availability, and quantity cap all come from Shopify responses. No cart value is recomputed in the storefront.

## Checkout-adjacent rows

- UX 015 (UPI/net banking/COD), UX 016 (card failure state), and UX 017 (domestic shipping rates) are Shopify Admin, payment-gateway, and shipping-zone configuration. This repository only sends the shopper to Shopify's `checkoutUrl`.
- UX 061 is a PDP issue. The bag now disables `+` at Shopify's available quantity; the PDP control is outside this branch.
- UX 062 is included because the promotional-code disclosure is rendered by the storefront bag summary, not Shopify checkout.

## Remaining limitations

- A "notify me when back" action needs a merchant-side back-in-stock service. The sold-out row offers choose-another-size, contact, save-to-wishlist, and remove instead.
- The undo notice is a new explicit add; an interrupted cart write is not retried or treated as exactly-once.
- Recommendations are server-rendered for the bag's first line and do not re-query after a client-only line change until the next navigation.
