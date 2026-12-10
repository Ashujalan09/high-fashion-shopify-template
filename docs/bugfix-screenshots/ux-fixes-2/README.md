# UX fixes 2 — review before/after

Branch: `ux-fixes-2`  
PR: [#30](https://github.com/NachiketKandari/high-fashion-shopify-template/pull/30)  
Before: `e012d08` (PR head before review)  
After: `f6ac109` (review fixes)  
Viewports: 1440 × 1000 and 390 × 844

## Findings

| Finding                                               | Before                              | After                              |
| ----------------------------------------------------- | ----------------------------------- | ---------------------------------- |
| Header contrast over the campaign film                | ![](before/header-1440.png)         | ![](after/header-1440.png)         |
| Card swatch targets (12px buttons before, 36px after) | ![](before/collection-1440.png)     | ![](after/collection-1440.png)     |
| Mobile card swatches                                  | ![](before/collection-390.png)      | ![](after/collection-390.png)      |
| Mobile `/collections/all` width                       | ![](before/collection-390-full.png) | ![](after/collection-390-full.png) |

Full pages: [before](before/collection-390-full.png) · [after](after/collection-390-full.png).

## Measurements

| Check                                      | Before                         | After               |
| ------------------------------------------ | ------------------------------ | ------------------- |
| Card swatch box                            | 12 × 12 (28px pseudo hit area) | 36 × 36             |
| PDP swatch box                             | 28/32 (36px pseudo hit area)   | 36 (28/32 visual)   |
| `/collections/all` document width at 390px | 404px                          | 390px               |
| Card swatch pitch                          | 18px                           | 36px                |
| Header scrim                               | none                           | paper 95% → 70% → 0 |

The PDP square stays on the label's left edge: label `x904`, square `x904` at 1440; label `x16`, square `x16` at 390.

## Verification

- `pnpm lint` — pass
- `pnpm typecheck` — pass
- `pnpm build` — pass
- `pnpm test:design` — 20/20
