# Customer support & contact evidence

Deployed baseline: `https://high-fashion-shopify-template.vercel.app` on 7 December 2026. Captured at
1440 × 1000 and 390 × 844.

## UX 027 — contact details and the unsupported call option

| State    | Evidence                                                                                                                                                               |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Deployed | [contact 1440](deployed/contact-1440.png) · [contact 390](deployed/contact-390.png)                                                                                    |
| Deployed | The page shows “Call us”, the placeholder `+91 90000 00000`, `hello@loremipsum.example` and `123 Example Street, Mumbai, India`.                                       |
| Branch   | Phone channel removed. Email and address come from the merchant's Shopify store. WhatsApp renders only when the shop metafield `custom.support_whatsapp` has a number. |

The store's Shopify Admin has `uniplusdev@gmail.com` as its contact email and
`Hiranandani Service Road, Sector 7, Kharghar, Panvel, Maharashtra 410210` as its billing address.
Shopify's Storefront API does not expose a structured shop phone, so WhatsApp is optional rather than a
placeholder link. Add the number in Shopify Admin → Custom data → Shop → Support WhatsApp.

## UX 028 — “Send us a message”

[Deployed submitted state](deployed/contact-submitted-1440.png) shows the dead end: the form replaces
itself with “Contact form not connected” and nothing is sent.

The branch validates both contact forms through `submitContactMessageAction` with a module-private
`z.strictObject` schema. The result is an explicit “Your message is ready” state with an email link;
values survive validation errors, the status receives focus, and a failure is announced. Delivery is
still blocked on a transport decision; see `docs/STUBS.md`.

## Verification

- `pnpm format`, `pnpm lint` (including the design gate), `pnpm typecheck` pass.
- The local branch server could not be started in this sandbox: Turbopack blocks FSEvent and the
  webpack fallback rejects Hydrogen's `https://cdn.shopify.com/storefront/standard-events.js` import.
  The Vercel preview built successfully, but its URL is protected by Vercel Authentication, so branch
  screenshots could not be captured here.
