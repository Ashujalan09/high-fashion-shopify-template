import crypto from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { expect, test, type Browser, type BrowserContext } from "@playwright/test";

function loadLocalEnv() {
  try {
    const contents = readFileSync(join(process.cwd(), ".env.local"), "utf8");
    for (const line of contents.split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!match) continue;

      let value = match[2].trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      process.env[match[1]] ??= value;
    }
  } catch {
    // The suite skips when the store credentials are absent.
  }
}

loadLocalEnv();

const API_VERSION = process.env.SHOPIFY_API_VERSION ?? "2026-10";
const BASE_URL = process.env.CART_BASE_URL ?? "http://localhost:3000";
const STORE_DOMAIN = process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN;
const STOREFRONT_TOKEN = process.env.NEXT_PUBLIC_SHOPIFY_STOREFRONT_ACCESS_TOKEN;
// The Playwright webServer starts the app with this secret; an external CART_BASE_URL must too.
const WEBHOOK_SECRET = "cart-e2e-secret";
const hasStoreCredentials = Boolean(STORE_DOMAIN && STOREFRONT_TOKEN);

interface CartLine {
  id: string;
  merchandise: { product: { title: string } };
  quantity: number;
}

interface CreatedCart {
  checkoutUrl: string;
  id: string;
  lines: { nodes: CartLine[] };
}

interface ProductVariant {
  id: string;
  productTitle: string;
  quantityAvailable: number;
  selectedOptions: { name: string; value: string }[];
}

test.describe("paid cart", () => {
  test.beforeEach(() => {
    test.skip(!hasStoreCredentials, "Set the Shopify Storefront credentials in .env.local.");
  });

  test("clears a paid cart and expires the cookie", async ({ browser }) => {
    const variant = await getVariant();
    const cart = await createCart(variant.id);
    await beginCheckout(browser, cart, variant.productTitle);
    await sendPaidWebhook(cart.id);

    const context = await openCart(browser, cart.id);
    const page = await context.newPage();
    await page.goto("/cart");

    await expect(page.getByRole("heading", { name: "Your bag is empty" })).toBeVisible();
    expect((await context.cookies()).find((cookie) => cookie.name === "cart")).toBeUndefined();
    await context.close();
  });

  test("keeps a line added after checkout", async ({ browser }) => {
    const [first, second] = await getVariants();
    const cart = await createCart(first.id);
    await beginCheckout(browser, cart, first.productTitle);
    await addLine(cart.id, second.id);
    await sendPaidWebhook(cart.id);

    const context = await openCart(browser, cart.id);
    const page = await context.newPage();
    await page.goto("/cart");

    await expect(page.getByLabel(`Quantity: ${lineName(second)}`, { exact: true })).toBeVisible();
    await expect(page.getByLabel(/^Quantity:/)).toHaveCount(1);
    expect((await context.cookies()).find((cookie) => cookie.name === "cart")).toBeTruthy();
    await context.close();
  });

  test("keeps only the quantity added after checkout", async ({ browser }) => {
    const variant = await getVariantWithQuantity(2);
    if (!variant) {
      test.skip(true, "The store has no variant with two units available.");
      return;
    }

    const cart = await createCart(variant.id);
    await beginCheckout(browser, cart, variant.productTitle);
    await setLineQuantity(cart.id, cart.lines.nodes[0].id, 2);
    await sendPaidWebhook(cart.id);

    const context = await openCart(browser, cart.id);
    const page = await context.newPage();
    await page.goto("/cart");

    const quantity = page.getByLabel(/^Quantity:/).first();
    await expect(quantity).toHaveValue("1");
    expect((await context.cookies()).find((cookie) => cookie.name === "cart")).toBeTruthy();
    await context.close();
  });

  test("leaves an unpaid cart intact", async ({ browser }) => {
    const variant = await getVariant();
    const cart = await createCart(variant.id);
    await beginCheckout(browser, cart, variant.productTitle);

    const context = await openCart(browser, cart.id);
    const page = await context.newPage();
    await page.goto("/cart");

    await expect(page.getByText(variant.productTitle, { exact: false })).toBeVisible();
    expect((await context.cookies()).find((cookie) => cookie.name === "cart")).toBeTruthy();
    await context.close();
  });

  test("reloads a bfcache restore after checkout", async ({ browser }) => {
    const variant = await getVariant();
    const cart = await createCart(variant.id);
    const context = await openCart(browser, cart.id);
    const page = await context.newPage();
    await page.goto("/cart");
    await expect(page.getByLabel(/^Quantity:/)).toBeVisible();

    await page.evaluate(() => window.sessionStorage.setItem("cart:checkout-pending", "1"));
    const reload = page.waitForEvent("framenavigated");
    const loaded = page.waitForEvent("load");
    await page
      .evaluate(() => {
        window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
      })
      .catch(() => {});
    await reload;
    await loaded;

    expect(
      await page.evaluate(() => window.sessionStorage.getItem("cart:checkout-pending")),
    ).toBeNull();
    await expect(page.getByLabel(/^Quantity:/)).toBeVisible();
    await context.close();
  });

  test("does not clear a different cart", async ({ browser }) => {
    const [first, second] = await getVariants();
    const paidCart = await createCart(first.id);
    await beginCheckout(browser, paidCart, first.productTitle);
    await sendPaidWebhook(paidCart.id);

    const otherCart = await createCart(second.id);
    const context = await openCart(browser, otherCart.id);
    const page = await context.newPage();
    await page.goto("/cart");

    await expect(page.getByLabel(`Quantity: ${lineName(second)}`, { exact: true })).toBeVisible();
    expect((await context.cookies()).find((cookie) => cookie.name === "cart")).toBeTruthy();
    await context.close();
  });
});

async function beginCheckout(browser: Browser, cart: CreatedCart, title: string) {
  const context = await openCart(browser, cart.id);
  const page = await context.newPage();
  await page.goto("/cart");
  await expect(page.getByText(title, { exact: false })).toBeVisible();

  const checkoutPath = new URL(cart.checkoutUrl).pathname;
  const navigation = page.waitForRequest(
    (request) => request.isNavigationRequest() && new URL(request.url()).pathname === checkoutPath,
  );
  await page.route(
    (url) => url.pathname === checkoutPath,
    (route) => route.abort(),
  );

  await page
    .getByRole("button", { name: "Checkout", exact: true })
    .filter({ visible: true })
    .click();
  await navigation;
  await context.close();
}

async function openCart(browser: Browser, cartId: string): Promise<BrowserContext> {
  const context = await browser.newContext();
  await context.addCookies([
    {
      name: "cart",
      sameSite: "Lax",
      url: BASE_URL,
      value: encodeURIComponent(
        cartId.startsWith("gid://shopify/Cart/")
          ? cartId.slice("gid://shopify/Cart/".length)
          : cartId,
      ),
    },
  ]);
  return context;
}

async function createCart(variantId: string): Promise<CreatedCart> {
  const data = await storefront<{
    cartCreate: { cart: CreatedCart; userErrors: { message: string }[] };
  }>(
    /* GraphQL */ `
      mutation CreateCart($lines: [CartLineInput!]!) {
        cartCreate(input: { buyerIdentity: { countryCode: IN }, lines: $lines }) {
          cart {
            id
            checkoutUrl
            lines(first: 20) {
              nodes {
                id
                quantity
                merchandise {
                  ... on ProductVariant {
                    product {
                      title
                    }
                  }
                }
              }
            }
          }
          userErrors {
            message
          }
        }
      }
    `,
    { lines: [{ merchandiseId: variantId, quantity: 1 }] },
  );

  const { cart, userErrors } = data.cartCreate;
  if (userErrors.length) throw new Error(userErrors.map((error) => error.message).join("; "));
  return cart;
}

async function addLine(cartId: string, variantId: string) {
  const data = await storefront<{
    cartLinesAdd: { userErrors: { message: string }[] };
  }>(
    /* GraphQL */ `
      mutation AddLine($cartId: ID!, $lines: [CartLineInput!]!) @inContext(country: IN) {
        cartLinesAdd(cartId: $cartId, lines: $lines) {
          userErrors {
            message
          }
        }
      }
    `,
    { cartId, lines: [{ merchandiseId: variantId, quantity: 1 }] },
  );

  const { userErrors } = data.cartLinesAdd;
  if (userErrors.length) throw new Error(userErrors.map((error) => error.message).join("; "));
}

async function setLineQuantity(cartId: string, lineId: string, quantity: number) {
  const data = await storefront<{
    cartLinesUpdate: { userErrors: { message: string }[] };
  }>(
    /* GraphQL */ `
      mutation SetLineQuantity($cartId: ID!, $lines: [CartLineUpdateInput!]!)
      @inContext(country: IN) {
        cartLinesUpdate(cartId: $cartId, lines: $lines) {
          userErrors {
            message
          }
        }
      }
    `,
    { cartId, lines: [{ id: lineId, quantity }] },
  );

  const { userErrors } = data.cartLinesUpdate;
  if (userErrors.length) throw new Error(userErrors.map((error) => error.message).join("; "));
}

async function sendPaidWebhook(cartId: string) {
  const cartToken = cartId.startsWith("gid://shopify/Cart/")
    ? cartId.slice("gid://shopify/Cart/".length).split("?")[0]
    : cartId;
  const body = JSON.stringify({
    cart_token: cartToken,
    id: Math.floor(Date.now() / 1000),
  });
  const hmac = crypto.createHmac("sha256", WEBHOOK_SECRET).update(body, "utf8").digest("base64");

  const response = await fetch(`${BASE_URL}/api/webhooks/shopify`, {
    body,
    headers: {
      "content-type": "application/json",
      "x-shopify-hmac-sha256": hmac,
      "x-shopify-topic": "orders/paid",
    },
    method: "POST",
  });
  expect(response.status).toBe(200);
}

async function getVariant(): Promise<ProductVariant> {
  const [variant] = await getVariants();
  return variant;
}

async function getVariantWithQuantity(minimum: number): Promise<ProductVariant | undefined> {
  return (await getVariants()).find((variant) => variant.quantityAvailable >= minimum);
}

async function getVariants(): Promise<ProductVariant[]> {
  const data = await storefront<{
    products: {
      nodes: {
        title: string;
        variants: {
          nodes: {
            availableForSale: boolean;
            id: string;
            quantityAvailable: number;
            selectedOptions: { name: string; value: string }[];
          }[];
        };
      }[];
    };
  }>(/* GraphQL */ `
    query Products @inContext(country: IN) {
      products(first: 20, sortKey: BEST_SELLING) {
        nodes {
          title
          variants(first: 20) {
            nodes {
              availableForSale
              id
              quantityAvailable
              selectedOptions {
                name
                value
              }
            }
          }
        }
      }
    }
  `);

  const variants = data.products.nodes
    .flatMap((product) =>
      product.variants.nodes
        .filter((variant) => variant.availableForSale)
        .map((variant) => ({
          id: variant.id,
          productTitle: product.title,
          quantityAvailable: variant.quantityAvailable,
          selectedOptions: variant.selectedOptions,
        })),
    )
    .filter(
      (variant, index, all) => all.findIndex((candidate) => candidate.id === variant.id) === index,
    );

  if (variants.length < 2) throw new Error("The store needs two available variants in India.");
  return variants;
}

function lineName(variant: ProductVariant): string {
  const options = variant.selectedOptions.filter((option) => option.value !== "Default Title");
  const colour = options.find((option) => /colou?r/i.test(option.name));
  const title = colour ? `${variant.productTitle} - ${colour.value}` : variant.productTitle;
  const variantLabel = options
    .filter((option) => option !== colour)
    .map((option) => option.value)
    .join(" · ");
  return variantLabel ? `${title}, ${variantLabel}` : title;
}

async function storefront<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const response = await fetch(`https://${STORE_DOMAIN}/api/${API_VERSION}/graphql.json`, {
    body: JSON.stringify({ query, variables }),
    headers: {
      "content-type": "application/json",
      "x-shopify-storefront-access-token": STOREFRONT_TOKEN as string,
    },
    method: "POST",
  });
  const payload = (await response.json()) as {
    data?: T;
    errors?: { message: string }[];
  };
  if (!response.ok || payload.errors?.length) {
    throw new Error(
      payload.errors?.map((error) => error.message).join("; ") ?? "Storefront API failed",
    );
  }
  return payload.data as T;
}
