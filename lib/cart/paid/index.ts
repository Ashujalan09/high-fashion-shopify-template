const CART_GID_PREFIX = "gid://shopify/Cart/";

// Matches Hydrogen's cart cookie lifetime so a marker never outlives the pointer it resolves.
export const CART_MARKER_TTL_SECONDS = 14 * 24 * 60 * 60;

export interface CheckoutLine {
  id: string;
  quantity: number;
}

export interface CheckoutSnapshot {
  lines: CheckoutLine[];
  startedAt: string;
}

// The order webhook carries the raw token; the cookie carries a URL-encoded GID that may include ?key=.
export function getCartToken(cartId: string | null | undefined): string | null {
  if (!cartId) return null;

  let decoded = cartId;
  try {
    decoded = decodeURIComponent(cartId);
  } catch {
    // A malformed escape is still a usable opaque token.
  }

  const withoutPrefix = decoded.startsWith(CART_GID_PREFIX)
    ? decoded.slice(CART_GID_PREFIX.length)
    : decoded;
  const [token] = withoutPrefix.split("?");
  return token?.trim() || null;
}
