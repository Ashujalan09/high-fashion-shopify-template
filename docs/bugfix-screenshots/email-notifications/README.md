# Email & notifications evidence

Shopify Admin: `dummy-store-f0ejfuh9.myshopify.com` (Lorem Ipsum / Uniplus Design Studio), checked
7 December 2026.

## UX 025 — email templates

Shopify already provides the transactional templates. No template files belong in this repository and
no code change can create or send them.

- [Customer notifications](admin/customer-notifications-1440.png) lists Order confirmation, Shipping
  confirmation, Order invoice, Order edited, Order canceled, Order refund, Return request approved,
  Customer account invite, Customer account welcome and the password-reset email.
- Sign-in is Shopify-hosted and passwordless. Shopify sends the one-time code; its content is not
  editable from the storefront.
- Marketing/communication email is not configured: no email app is installed. The site newsletter
  form is a registered stub and renders an unavailable status.

Merchant action: configure a custom sending domain. The Admin warning says the current public Gmail
sender makes customers see `store+82017583202@shopifyemail.com` instead of the brand address. Also
verify the order, shipping and account templates before launch.

## UX 056 — cancellation and modification notifications

- [Customer notifications](admin/customer-notifications-1440.png) lists **Order canceled** (“Sent if a
  customer cancels their order”), **Order edited** (“Sent when an order is edited”) and **Request
  received** (“Sent to confirm a customer's return or cancellation request was received”).
- The storefront submits `orderRequestEdit` removals; the merchant resolves the request in Shopify.
  The notification is sent by Shopify Admin, not by repository code.
- There is no self-serve order-modification flow in the storefront. Address and item changes remain
  support-mediated.

Merchant action: confirm the three templates are enabled and that the sender domain is verified.
