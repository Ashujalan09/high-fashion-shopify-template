# Product detail page — proof

Branch: `fix/pdp-ux-2026-12-06`, rebased on `origin/main` `87b1842`.

- **Branch runtime:** local `pnpm dev --port 3112`
- **Deployed baseline:** `https://high-fashion-shopify-template.vercel.app`
- **Product:** `/products/animal-poplin-bralette` (all sizes report one unit in stock)
- **Viewports:** 1440×900 and 390×844

## Proof by issue

| Issue  | Branch screenshots                                                                               | Deployed baseline                                           |
| ------ | ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------- |
| UX 044 | `ux-044-desktop.png`, `ux-044-desktop-saved.png`, `ux-044-mobile.png`, `ux-044-mobile-saved.png` | `deployed/ux-044-desktop.png`, `deployed/ux-044-mobile.png` |
| UX 045 | `ux-045-desktop.png`, `ux-045-mobile.png`                                                        | `deployed/ux-045-desktop.png`, `deployed/ux-045-mobile.png` |
| UX 046 | `ux-046-desktop.png`, `ux-046-mobile.png`                                                        | `deployed/ux-046-desktop.png`, `deployed/ux-046-mobile.png` |
| UX 047 | `ux-047-desktop.png`, `ux-047-mobile.png`                                                        | `deployed/ux-047-desktop.png`, `deployed/ux-047-mobile.png` |
| UX 048 | `ux-048-desktop.png`, `ux-048-mobile.png`                                                        | `deployed/ux-048-desktop.png`, `deployed/ux-048-mobile.png` |
| UX 049 | `ux-049-desktop.png`, `ux-049-mobile.png`, `ux-049-mobile-sticky.png`                            | `deployed/ux-049-desktop.png`, `deployed/ux-049-mobile.png` |
| UX 050 | `ux-050-desktop.png`, `ux-050-mobile.png`                                                        | `deployed/ux-050-desktop.png`, `deployed/ux-050-mobile.png` |
| UX 052 | `ux-052-desktop.png`, `ux-052-mobile.png`                                                        | `deployed/ux-052-desktop.png`, `deployed/ux-052-mobile.png` |
| UX 053 | `ux-053-desktop.png`, `ux-053-mobile.png`                                                        | `deployed/ux-053-desktop.png`, `deployed/ux-053-mobile.png` |
| UX 054 | `ux-054-desktop.png`, `ux-054-mobile.png`                                                        | `deployed/ux-054-desktop.png`, `deployed/ux-054-mobile.png` |
| UX 061 | `ux-061-desktop.png`, `ux-061-mobile.png`                                                        | `deployed/ux-061-desktop.png`, `deployed/ux-061-mobile.png` |
| UX 067 | `ux-067-desktop.png`, `ux-067-mobile.png`                                                        | `deployed/ux-067-desktop.png`, `deployed/ux-067-mobile.png` |

## What the screenshots show

- **UX 044:** the title row carries a borderless bookmark control labelled `Save`. Saving fills the
  bookmark, changes the label to `Saved`, sets `aria-pressed`, and updates the header wishlist count.
  The control keeps a 36px minimum target.
- **UX 045:** the panel gap is 24px mobile / 32px desktop, `Color` and its swatches share one row, and
  the desktop size boxes are 40px. The information column is about 56px shorter than the baseline.
- **UX 046:** the product name is an `h1` at 22px/29px on desktop (18px/23px on mobile). The baseline
  was 12px/16px semibold; the semantic `h1` already existed.
- **UX 047:** swatches are 20px mobile / 24px desktop, and the label names the selection
  (`Color: Brown`). The hit target stays 36px.
- **UX 048:** recommendation images are 360×540 at 1440px and 195×292 at 390px, the catalogue's 2/3
  ratio, four/two-column grid and gutters. The cards inherit the ratio from the catalogue card.
- **UX 049:** on mobile, a fixed `Add to cart` bar appears once the inline button scrolls above the
  viewport and stays until the detail section leaves. Desktop already pins the information column;
  the screenshot shows the button still visible at scroll 1600.
- **UX 050:** the disclosure headings are `Description`, `Details` and `Shipping`.
- **UX 052:** recommendation titles take the full card width with the price below, so
  `Slit Racer Back Shirt`, `Cover Belted Slit Pants` and the rest are not truncated.
- **UX 053:** the disclosure chevron is 16px with a 1.5 stroke instead of 12px with 1.25.
- **UX 054:** `Inclusive of all taxes` sits below the price for uniform and variant prices.
- **UX 061:** the PDP renders the quantity picker. The increment is disabled at the selected variant's
  `quantityAvailable` and its accessible label reports `Only 1 available`; the stock notice stays
  visible under the size row.
- **UX 067:** `Back to products` returns to the previous collection URL, filters included, and
  restores the grid scroll position. Direct visits fall back to `/collections/all`.

## Verification

- `pnpm typecheck` and `pnpm lint` pass.
- `pnpm test:design` passes 20/20.
- Browser checks covered the wishlist toggle and header count, quantity cap, sticky CTA submission,
  accordion labels and chevron size, recommendation card measurements, and back navigation from
  `/collections/all?sort=price-asc` at scroll 1400.
