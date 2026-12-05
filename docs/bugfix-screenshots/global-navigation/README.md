# Global navigation & design system — proof

Branch: `fix/global-navigation-design-system`, based on `origin/main` `6774a96`.

- **Branch runtime:** local `pnpm dev` server; the account/session proof was captured through the
  whitelisted ngrok tunnel `https://pointing-backtrack-maturing.ngrok-free.dev`
- **Deployed baseline:** `https://high-fashion-shopify-template.vercel.app`
- **Side-by-side page:** [`compare.html`](./compare.html)
- **Decision log:** [`../../GLOBAL-NAV-DECISIONS.md`](../../GLOBAL-NAV-DECISIONS.md)

## Proof by issue

| Issue  | Branch screenshots                                                                                                                                                                                   | Deployed baseline                                                                                                                                                                 |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| UX 005 | Retained from `main`; no branch screenshot                                                                                                                                                           | `deployed/ux-005-search-open-desktop.png`                                                                                                                                         |
| UX 007 | `ux-007-035-ink-consistency-login.png`, `ux-007-035-audit.png`                                                                                                                                       | `deployed/ux-007-035-login.png`                                                                                                                                                   |
| UX 029 | `ux-029-search-border-rest.png`, `ux-029-search-border-focused.png`                                                                                                                                  | `deployed/ux-029-search-border-rest.png`, `deployed/ux-029-search-border-focused.png`                                                                                             |
| UX 031 | `ux-031-034-nav-women-men-desktop.png`, `ux-031-034-nav-mobile-menu.png`, `ux-031-034-home-woman.png`, `ux-031-034-home-man.png`, `ux-031-034-collection-women.png`, `ux-031-034-collection-men.png` | `deployed/ux-031-nav-desktop.png`, `deployed/ux-031-home-woman.png`, `deployed/ux-031-home-man.png`, `deployed/ux-031-collection-women.png`, `deployed/ux-031-collection-men.png` |
| UX 032 | `ux-032-wishlist-count-desktop.png`, `ux-032-wishlist-count-mobile.png`                                                                                                                              | `deployed/ux-032-wishlist-desktop.png`                                                                                                                                            |
| UX 033 | `ux-033-account-logged-out.png`, `ux-033-account-logged-in.png`, `ux-033-account-logged-in-full.png`, `ux-033-account-fallback-skeleton.png`                                                         | `deployed/ux-033-account-desktop.png`, `deployed/ux-033-account-fallback.png`                                                                                                     |
| UX 034 | `ux-031-034-nav-categories-panel.png`, `ux-031-034-nav-categories-desktop.png`, `ux-031-034-nav-mobile-menu.png`                                                                                     | `deployed/ux-034-nav-categories-panel.png`                                                                                                                                        |
| UX 035 | `ux-007-035-ink-consistency-login.png`                                                                                                                                                               | `deployed/ux-007-035-login.png`                                                                                                                                                   |
| UX 038 | `ux-038-inr-price-card.png`, `ux-038-inr-prices-desktop.png`                                                                                                                                         | `deployed/ux-038-inr-price-card.png`, `deployed/ux-038-inr-prices-desktop.png`                                                                                                    |
| UX 051 | `ux-051-trending-searches.png`                                                                                                                                                                       | `deployed/ux-051-trending.png`                                                                                                                                                    |

## What the screenshots show

- **UX 005:** retained the existing `main` behavior. Search stays “Search” (icon on mobile) and
  toggles the panel open/closed; there is no X swap in the header. The deployed baseline screenshot
  records the retained behavior.
- **UX 007 / UX 035:** deployed login text includes `rgb(0, 0, 0)`; the branch computes every text
  role to `rgb(53, 53, 53)` or `rgb(102, 102, 102)` with no pure-black text. The audit card records
  the before/after contrast: hover 3.64 → 6.58, compare-at 1.98 → 5.74, error 4.13 → 5.28.
- **UX 029:** deployed resting underline is `rgb(53, 53, 53)` / 1px; the branch is
  `rgb(220, 220, 220)` / 1px, and both focus at `rgb(53, 53, 53)` / 2px.
- **UX 031 / UX 034:** Women and Men are used in the desktop navigation and mobile menu. Home
  category tiles say “Shop for Women” and “Shop for Men”; the `/collections/womenswear` and
  `/collections/menswear` collection titles, metadata and Schema.org names are “Women” and “Men”
  (the Shopify handles stay unchanged). Category labels are singular in the menus.
- **UX 032:** desktop text count matches the Bag (`Wishlist (6)` beside `Bag (1)`); the deployed
  header shows `Wishlist` with no count. Mobile uses a heart with a small count badge when non-zero.
- **UX 033:** deployed is always “Account”; the branch shows “Login” logged out and “My Account”
  with the real UniPlus session. While the session streams, the branch fallback is a neutral
  skeleton instead of the word “Account”, so no wrong label paints before the state resolves.
- **UX 038:** deployed shows `₹20,900.00`; the branch shows `₹20,900`.
- **UX 051:** deployed shows the static six terms; the branch leads with recorded searches such as
  “velvet trousers”.

Verification: `pnpm typecheck` and `pnpm lint` pass. `pnpm test:design` is 19/20: the remaining
36px-target test flags the 18px product title links on `/collections/all`, which measure 18px on the
deployed baseline too; that is pre-existing PLP scope, not introduced here.
