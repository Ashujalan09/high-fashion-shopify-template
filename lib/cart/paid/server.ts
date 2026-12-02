// Marker/snapshot contract and operations: docs/PAID-CART-CLEARING.md.
import {
  CART_MARKER_TTL_SECONDS,
  type CheckoutLine,
  type CheckoutSnapshot,
  getCartToken,
} from "@/lib/cart/paid/index";

const CHECKOUT_PREFIX = "cart:checkout:";
const PAID_PREFIX = "cart:paid:";
const REDIS_TIMEOUT_MS = 2_000;

const UPSTASH_REDIS_REST_URL = process.env.UPSTASH_REDIS_REST_URL;
const UPSTASH_REDIS_REST_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;

interface MemoryEntry {
  expiresAt: number;
  value: string;
}

// Next bundles the proxy and route handlers separately, so a module-level Map would not be shared.
const globalStore = globalThis as typeof globalThis & {
  cartMarkerMemory?: Map<string, MemoryEntry>;
};
const memory = (globalStore.cartMarkerMemory ??= new Map<string, MemoryEntry>());

function isRedisConfigured(): boolean {
  return Boolean(UPSTASH_REDIS_REST_URL && UPSTASH_REDIS_REST_TOKEN);
}

function readMemory(key: string): string | null {
  const entry = memory.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    memory.delete(key);
    return null;
  }
  return entry.value;
}

async function redis(command: string, init?: RequestInit): Promise<unknown> {
  const base = UPSTASH_REDIS_REST_URL as string;
  const headers = new Headers(init?.headers);
  headers.set("authorization", `Bearer ${UPSTASH_REDIS_REST_TOKEN}`);

  const response = await fetch(`${base.endsWith("/") ? base : `${base}/`}${command}`, {
    ...init,
    headers,
    signal: AbortSignal.timeout(REDIS_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Redis REST returned ${response.status}`);

  const payload = (await response.json()) as { error?: string; result?: unknown };
  if (payload.error) throw new Error(payload.error);
  return payload.result;
}

async function readValue(key: string): Promise<string | null> {
  if (!isRedisConfigured()) return readMemory(key);
  const result = await redis(`get/${encodeURIComponent(key)}`);
  return typeof result === "string" ? result : null;
}

async function writeValue(key: string, value: string): Promise<void> {
  if (!isRedisConfigured()) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are required to clear a paid cart.",
      );
    }
    memory.set(key, { expiresAt: Date.now() + CART_MARKER_TTL_SECONDS * 1000, value });
    return;
  }

  await redis(`set/${encodeURIComponent(key)}?EX=${CART_MARKER_TTL_SECONDS}`, {
    body: value,
    method: "POST",
  });
}

export async function markCartPaid(cartId: string, orderId: string): Promise<void> {
  const token = getCartToken(cartId);
  if (!token) return;

  await writeValue(
    `${PAID_PREFIX}${token}`,
    JSON.stringify({ orderId, paidAt: new Date().toISOString() }),
  );
}

export async function isCartPaid(cartId: string): Promise<boolean> {
  const token = getCartToken(cartId);
  if (!token) return false;

  try {
    return (await readValue(`${PAID_PREFIX}${token}`)) !== null;
  } catch (error) {
    console.error("Paid cart lookup failed", error);
    return false;
  }
}

export async function rememberCheckout(cartId: string, lines: CheckoutLine[]): Promise<void> {
  const token = getCartToken(cartId);
  if (!token) return;

  const snapshot: CheckoutSnapshot = {
    lines: lines.filter((line) => line.id && line.quantity > 0),
    startedAt: new Date().toISOString(),
  };
  await writeValue(`${CHECKOUT_PREFIX}${token}`, JSON.stringify(snapshot));
}

export async function getCheckoutSnapshot(cartId: string): Promise<CheckoutSnapshot | undefined> {
  const token = getCartToken(cartId);
  if (!token) return undefined;

  try {
    const value = await readValue(`${CHECKOUT_PREFIX}${token}`);
    if (!value) return undefined;

    const parsed = JSON.parse(value) as Partial<CheckoutSnapshot>;
    if (
      !Array.isArray(parsed.lines) ||
      !parsed.lines.every(
        (line) =>
          typeof line?.id === "string" && typeof line?.quantity === "number" && line.quantity > 0,
      )
    ) {
      return undefined;
    }
    return { lines: parsed.lines, startedAt: parsed.startedAt ?? "" };
  } catch (error) {
    console.error("Checkout snapshot lookup failed", error);
    return undefined;
  }
}
