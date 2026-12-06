"use client";

import { XIcon } from "lucide-react";
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import { useCart, useCartForm } from "@/lib/cart/client";
import type { CartLine } from "@/lib/cart/types";

interface RemovedLine {
  line: CartLine;
  movedToWishlist: boolean;
}

interface CartRemovalContextValue {
  announceRemoval: (line: CartLine, options?: { movedToWishlist?: boolean }) => void;
}

const CartRemovalContext = createContext<CartRemovalContextValue | null>(null);

const PENDING_TIMEOUT_MS = 15_000;
const UNDO_TIMEOUT_MS = 10_000;

export function CartRemovalProvider({ children }: { children: ReactNode }) {
  const lines = useCart((state) => state.data.lines.nodes);
  const [removed, setRemoved] = useState<RemovedLine[]>([]);
  const pending = useRef(new Map<string, RemovedLine>());

  const announceRemoval = useCallback((line: CartLine, options?: { movedToWishlist?: boolean }) => {
    const entry = {
      line,
      movedToWishlist: options?.movedToWishlist ?? false,
    };
    pending.current.set(line.id, entry);
    window.setTimeout(() => pending.current.delete(line.id), PENDING_TIMEOUT_MS);
  }, []);

  useEffect(() => {
    if (pending.current.size === 0) return;
    const present = new Set(lines.map((line) => line.id));
    const settled = [...pending.current.values()].filter(({ line }) => !present.has(line.id));
    if (settled.length === 0) return;
    for (const { line } of settled) pending.current.delete(line.id);
    setRemoved((current) => [...settled, ...current].slice(0, 3));
  }, [lines]);

  const dismiss = useCallback((lineId: string) => {
    setRemoved((current) => current.filter(({ line }) => line.id !== lineId));
  }, []);

  return (
    <CartRemovalContext.Provider value={{ announceRemoval }}>
      {children}
      <CartUndoToast items={removed} onDismiss={dismiss} />
    </CartRemovalContext.Provider>
  );
}

export function useCartRemoval() {
  const context = useContext(CartRemovalContext);
  if (!context) throw new Error("useCartRemoval must be used within CartRemovalProvider");
  return context;
}

function CartUndoToast({
  items,
  onDismiss,
}: {
  items: RemovedLine[];
  onDismiss: (lineId: string) => void;
}) {
  const item = items[0];

  useEffect(() => {
    if (!item) return;
    const timeout = window.setTimeout(() => onDismiss(item.line.id), UNDO_TIMEOUT_MS);
    return () => window.clearTimeout(timeout);
  }, [item, onDismiss]);

  if (!item) return null;

  return (
    <div
      aria-live="polite"
      className="fixed right-4 bottom-36 left-4 z-(--z-toast) flex max-w-sm items-start gap-3 border border-ink bg-paper p-4 desktop:right-6 desktop:bottom-6 desktop:left-auto desktop:w-96"
      role="status"
    >
      <div className="grid min-w-0 flex-1 gap-1">
        <p className="type-meta-semibold text-ink">
          {item.movedToWishlist ? "Saved to wishlist" : "Item removed"}
        </p>
        <p className="type-label truncate text-ink-muted">{cartLineLabel(item.line)}</p>
      </div>
      <UndoForm item={item} onDone={() => onDismiss(item.line.id)} />
      <button
        aria-label="Dismiss removal notice"
        className="focus-ring -m-2 flex size-9 shrink-0 cursor-pointer items-center justify-center"
        onClick={() => onDismiss(item.line.id)}
        type="button"
      >
        <XIcon aria-hidden="true" className="size-4" strokeWidth={1.25} />
      </button>
    </div>
  );
}

function UndoForm({ item, onDone }: { item: RemovedLine; onDone: () => void }) {
  const { formProps, register } = useCartForm();
  const { line } = item;
  const merchandiseId = line.merchandise?.id;
  const sellingPlanId = line.sellingPlanAllocation?.sellingPlan.id;

  if (!merchandiseId) return null;

  return (
    <form
      {...formProps({ afterSubmit: onDone })}
      aria-label="Undo item removal"
      className="shrink-0"
    >
      <input type="hidden" {...register("merchandiseId", { value: merchandiseId })} />
      <input type="hidden" {...register("quantity", { value: Math.max(1, line.quantity) })} />
      {sellingPlanId ? (
        <input type="hidden" {...register("sellingPlanId", { value: sellingPlanId })} />
      ) : null}
      {(line.attributes ?? [])
        .filter((attribute): attribute is { key: string; value: string } =>
          Boolean(attribute.value),
        )
        .map(({ key, value }) => (
          <input key={key} type="hidden" {...register("attributeValue", { key, value })} />
        ))}
      <button
        {...register("add")}
        className="type-meta-bold focus-ring cursor-pointer underline underline-offset-4"
        type="submit"
      >
        Undo
      </button>
    </form>
  );
}

function cartLineLabel(line: CartLine) {
  const title = line.merchandise?.product.title || "Item";
  const values = (line.merchandise?.selectedOptions ?? [])
    .filter((option) => option.value !== "Default Title")
    .map((option) => option.value);
  return values.length ? `${title}, ${values.join(" · ")}` : title;
}
