# PLP audit screenshots

Production baseline: `https://high-fashion-shopify-template.vercel.app` on 5 December 2026.

Branch: `fix/plp-audit-findings`, based on `origin/main` at `e5d28de`. The branch was served from
`http://localhost:3111` and the ngrok host `pointing-backtrack-maturing.ngrok-free.dev`.

Captured at 1440 × 1000 and 390 × 844. The consent banner and the Next.js development indicator were
removed from the branch captures so the product surfaces are unobstructed.

Open [compare.html](compare.html) for the full deployed-left / branch-right set.

## Issue map

| Issue | What changed                                                                             | Images                                                                                                                                                                                                              |
| ----- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 006   | Density controls read 8px apart; the selected control has a fill and an ink-strong icon. | [deployed](deployed/ux006-toolbar-1440.png) · [branch](ux006-toolbar-1440.png)                                                                                                                                      |
| 008   | Active tab keeps 14/18/400, so labels no longer change width.                            | [deployed All](deployed/ux008-036-tabs-all-1440.png) · [branch All](ux008-036-tabs-all-1440.png) · [deployed Bralettes](deployed/ux008-tabs-bralettes-1440.png) · [branch Bralettes](ux008-tabs-bralettes-1440.png) |
| 009   | Zero-product tabs are removed; the current tab is kept.                                  | [deployed](deployed/ux008-036-tabs-all-1440.png) · [branch](ux008-036-tabs-all-1440.png)                                                                                                                            |
| 010   | Filter CTA fills with ink and shows its count when filters are active.                   | [deployed](deployed/ux010-filter-active-1440.png) · [branch](ux010-filter-active-1440.png)                                                                                                                          |
| 011   | Save control stays in the caption as the deployed inline bookmark.                       | [deployed](deployed/ux011-021-041-card-save-colour-1440.png) · [branch](ux011-021-041-card-save-colour-1440.png)                                                                                                    |
| 012   | Mobile tabs are one left-aligned scroll row instead of three wrapped rows.               | [deployed](deployed/ux012-tabs-mobile-390.png) · [branch](ux012-tabs-mobile-390.png)                                                                                                                                |
| 013   | Empty mobile listing fills the viewport and keeps the footer below the fold.             | [deployed](deployed/ux013-empty-390.png) · [branch](ux013-empty-390.png)                                                                                                                                            |
| 019   | Density and view controls show a surface hover; the selected density stays.              | [deployed](deployed/ux019-toolbar-hover-1440.png) · [branch](ux019-toolbar-hover-1440.png)                                                                                                                          |
| 020   | Filter options use a surface hover and a visible focus ring.                             | [deployed](deployed/ux020-filter-option-hover-1440.png) · [branch](ux020-filter-option-hover-1440.png)                                                                                                              |
| 021   | Real variant colours appear as dots with a +N remainder.                                 | [deployed](deployed/ux011-021-041-card-save-colour-1440.png) · [branch](ux011-021-041-card-save-colour-1440.png)                                                                                                    |
| 022   | Colour facets render as swatch + label + count when Shopify provides them.               | [deployed](deployed/ux022-filter-sheet-1440.png) · [branch](ux022-filter-sheet-1440.png)                                                                                                                            |
| 023   | Every size renders in the hover strip, including out-of-stock sizes.                     | [deployed](deployed/ux023-043-card-sizes-hover-1440.png) · [branch](ux023-043-card-sizes-hover-1440.png)                                                                                                            |
| 024   | PLP tabs read the matching global-menu column; men's pages use men's tabs.               | [deployed](deployed/ux024-tabs-order-1440.png) · [branch](ux024-tabs-order-1440.png)                                                                                                                                |
| 030   | Every tab shows its published product count.                                             | [deployed](deployed/ux008-036-tabs-all-1440.png) · [branch](ux008-036-tabs-all-1440.png)                                                                                                                            |
| 036   | Active tab is ink-strong and underlined; inactive tabs are muted.                        | [deployed](deployed/ux008-036-tabs-all-1440.png) · [branch](ux008-036-tabs-all-1440.png)                                                                                                                            |
| 037   | Toolbar-to-card gap is 25px instead of 64px.                                             | [deployed](deployed/ux037-controls-grid-1440.png) · [branch](ux037-controls-grid-1440.png)                                                                                                                          |
| 039   | Status badge area with Sold out, Sale, Low stock and New rules.                          | [deployed low stock](deployed/ux039-badge-low-stock-1440.png) · [branch low stock](ux039-badge-low-stock-1440.png) · [deployed new](deployed/ux039-badge-new-1440.png) · [branch new](ux039-badge-new-1440.png)     |
| 040   | Mobile product names wrap to two lines.                                                  | [deployed](deployed/ux040-name-wrap-390.png) · [branch](ux040-name-wrap-390.png)                                                                                                                                    |
| 041   | Save bookmark stays in the caption beside the title.                                     | [deployed](deployed/ux011-021-041-card-save-colour-1440.png) · [branch](ux011-021-041-card-save-colour-1440.png)                                                                                                    |
| 042   | Browse controls stay under the header while the grid scrolls.                            | [deployed](deployed/ux042-sticky-1440.png) · [branch](ux042-sticky-1440.png)                                                                                                                                        |
| 043   | Unavailable sizes are muted, disabled and struck through.                                | [deployed](deployed/ux023-043-card-sizes-hover-1440.png) · [branch](ux023-043-card-sizes-hover-1440.png)                                                                                                            |
| 064   | Men's listing media and collection membership are Shopify data.                          | [deployed](deployed/ux064-men-1440.png) · [branch](ux064-men-1440.png)                                                                                                                                              |

## Measurements

Raw values are in [measurements.json](measurements.json).

- **008:** production's active Bralette tab is 4.5px wider than inactive and shifts Shirt by 4.5px;
  the branch delta is 0px.
- **012:** production's mobile tab row is 80px tall across two rows with no scroll; the branch is
  a 36px row with 717px of content scrolling inside a 358px box.
- **037:** toolbar bottom to first card top is 64px on production and 25px on the branch.
- **042:** after scrolling 700px, the branch toolbar top is 74px, directly under the 74px header;
  production has no toolbar in the viewport.

## Shopify and Admin work

**022 — colour filter.** The live Storefront API currently returns only `filter.v.availability` and
`filter.v.price` for this store. Search & Discovery controls that list, and Shopify ignores a
`variantOption` filter when Colour is not configured. The storefront can therefore only make the UI
ready: it detects colour facets by `presentation: SWATCH` or a `color`/`colour` label/key, renders
swatch + label + count rows, and keeps the existing multi-select toggle. The product cards already read
real variant colour values. To make the filter appear, Admin must enable Colour in Search & Discovery
(ideally from the `Color` variant option or `custom.colour_family`) and provide swatch values.

**064 — men's media.** The `menswear` collection contains unisex products whose media are women's looks:
`shoulder-padded-shirt` and `velvet-denims` use `W_*` images in
`scripts/data/uniplus-catalog.json`, and `tucked-jacket` is photographed on a woman. The men's `Shorts`
destination `/collections/shorts` contains only women's shorts. There is no repo-side collection-to-image
mapping to fix; Admin must assign gender-appropriate media and collection membership.

## Verification

- `pnpm typecheck` — pass
- `pnpm lint` — pass, including the design gate
- `DESIGN_BASE_URL=http://localhost:3111 pnpm test:design` — 20/20 pass
- The production baseline before the branch had 19/20 design tests passing; the remaining target-size
  failure on PLP and search product title links is fixed by this branch.
