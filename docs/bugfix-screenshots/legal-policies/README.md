# Legal & store policies evidence

Deployed baseline: `https://high-fashion-shopify-template.vercel.app` on 7 December 2026.

## UX 026 — return policy

The return policy is already drafted and published. No code change is needed for this row.

- [Deployed refund policy](deployed/refund-policy-1440.png) renders the Shopify policy at
  `/policies/refund-policy` with “Last updated: November 4, 2026”, returns eligibility, how to start a
  return, damages, exceptions, exchanges and refunds.
- [Shopify Admin policies](admin/policies-1440.png) shows Return and refund, Privacy, Terms of service
  and Shipping policies as **Published**. Contact information, Legal notice and the purchase-options
  cancellation policy are not set; those are separate merchant decisions.
- The footer links “Returns & Exchange” to the published Shopify page `/pages/returns-exchanges`, and
  the header utility links “Returns” to `/policies/refund-policy`. Both routes return `200` on the
  deployed baseline.

Merchant-owned: policy wording and the checkout policy links come from Shopify Admin → Settings →
Policies. Legal review of the seeded pages remains a merchant action.
