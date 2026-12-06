"use client";

import { cn } from "cn";
import { Loader2, PencilIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { loadCartLineVariantsAction } from "@/lib/cart/action";
import { updateCartLineVariant, useCartActions } from "@/lib/cart/client";
import type { CartLine } from "@/lib/cart/types";

type VariantData = NonNullable<Awaited<ReturnType<typeof loadCartLineVariantsAction>>>;
type Variant = VariantData["variants"][number];

interface CartLineVariantEditorProps {
  label: string;
  line: CartLine;
}

export function CartLineVariantEditor({ label, line }: CartLineVariantEditorProps) {
  const { refresh } = useCartActions();
  const [open, setOpen] = useState(false);
  const [data, setData] = useState<VariantData | null>(null);
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const productId =
    typeof line.merchandise?.product.id === "string" ? line.merchandise.product.id : undefined;

  async function loadVariants() {
    if (!productId) return;
    setIsLoading(true);
    setLoadFailed(false);
    try {
      const result = await loadCartLineVariantsAction(productId);
      if (!result) {
        setLoadFailed(true);
        return;
      }
      setData(result);
      setSelected((current) => fillSelection(current, result));
    } catch {
      setLoadFailed(true);
    } finally {
      setIsLoading(false);
    }
  }

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen);
    if (!nextOpen) return;
    setError(null);
    const initial = selectionFromLine(line);
    setSelected(data ? fillSelection(initial, data) : initial);
    if (!data) void loadVariants();
  }

  const selectedVariant = data ? findVariant(data.variants, data.options, selected) : undefined;
  const hasChanges = selectedVariant?.id !== line.merchandise?.id;
  const quantityAvailable = selectedVariant?.quantityAvailable ?? null;
  const requestedQuantity = Math.max(1, line.quantity);
  const nextQuantity =
    quantityAvailable !== null && quantityAvailable > 0
      ? Math.min(requestedQuantity, quantityAvailable)
      : requestedQuantity;
  const canUpdate = Boolean(selectedVariant?.availableForSale) && hasChanges && !isSaving;

  async function save() {
    if (!selectedVariant || !canUpdate) return;
    setIsSaving(true);
    setError(null);
    const result = await updateCartLineVariant({
      attributes: (line.attributes ?? []).flatMap(({ key, value }) =>
        value === null ? [] : [{ key, value }],
      ),
      lineId: line.id,
      merchandiseId: selectedVariant.id,
      quantity: nextQuantity,
      sellingPlanId: line.sellingPlanAllocation?.sellingPlan.id,
    });
    if (!result.ok) {
      setError(result.message ?? "We couldn't update this item. Please try again.");
      setIsSaving(false);
      return;
    }
    try {
      await refresh();
    } catch {
      // The cart network notice reports a failed refresh; the mutation already succeeded.
    }
    setIsSaving(false);
    setOpen(false);
  }

  return (
    <Dialog onOpenChange={handleOpenChange} open={open}>
      <DialogTrigger
        aria-label={`Edit size or colour for ${label}`}
        className="focus-ring flex min-h-9 min-w-9 cursor-pointer items-start justify-center px-0 text-ink transition-colors hover:text-ink-muted disabled:cursor-not-allowed disabled:opacity-40"
        type="button"
      >
        <span className="type-meta-bold hidden desktop:inline">edit</span>
        <PencilIcon aria-hidden="true" className="size-4 desktop:hidden" strokeWidth={1.25} />
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit item</DialogTitle>
          <DialogDescription>{label}</DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <p className="type-body-sm inline-flex items-center gap-2.5 text-ink" role="status">
            <Loader2 aria-hidden="true" className="size-4 animate-spin" strokeWidth={1.5} />
            Loading options…
          </p>
        ) : loadFailed ? (
          <div className="grid justify-items-start gap-3">
            <p className="type-body-sm text-error-rule" role="alert">
              We couldn&apos;t load the size and colour options.
            </p>
            <Button onClick={() => void loadVariants()} size="sm" type="button" variant="outline">
              Try again
            </Button>
          </div>
        ) : data ? (
          <div className="grid gap-5">
            {data.options.map((option) => (
              <fieldset className="grid gap-2" key={option.name}>
                <legend className="type-control text-ink">{optionLabel(option.name)}</legend>
                <div className="flex flex-wrap gap-2">
                  {option.values.map((value) => {
                    const isSelected = selected[option.name] === value.name;
                    const isAvailable = valueIsAvailable(
                      data.variants,
                      selected,
                      option.name,
                      value.name,
                    );
                    return (
                      <button
                        aria-pressed={isSelected}
                        className={cn(
                          "type-label focus-ring inline-flex min-h-9 min-w-9 cursor-pointer items-center justify-center border px-2 transition-colors",
                          isSelected && isAvailable
                            ? "border-ink bg-ink text-inverse"
                            : isAvailable
                              ? "border-rule text-ink hover:border-ink"
                              : "cursor-not-allowed border-rule bg-surface text-ink-muted line-through",
                        )}
                        disabled={!isAvailable}
                        key={value.name}
                        onClick={() => {
                          setSelected((current) => ({ ...current, [option.name]: value.name }));
                          setError(null);
                        }}
                        type="button"
                      >
                        {value.name}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ))}
            {selectedVariant?.availableForSale && quantityAvailable !== null ? (
              <p className="type-label text-ink-muted">
                {quantityAvailable <= 3
                  ? `Only ${quantityAvailable} available`
                  : `${quantityAvailable} available`}
                {nextQuantity < requestedQuantity
                  ? ` · Quantity will be reduced to ${nextQuantity}`
                  : null}
              </p>
            ) : null}
            {error ? (
              <p className="type-body-sm text-error-rule" role="alert">
                {error}
              </p>
            ) : null}
          </div>
        ) : null}

        <DialogFooter>
          <Button disabled={!canUpdate} onClick={() => void save()} type="button">
            {isSaving ? <Loader2 aria-hidden="true" className="size-4 animate-spin" /> : null}
            {isSaving ? "Updating…" : "Update item"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function selectionFromLine(line: CartLine): Record<string, string> {
  return Object.fromEntries(
    (line.merchandise?.selectedOptions ?? []).map(({ name, value }) => [name, value]),
  );
}

function fillSelection(
  selection: Record<string, string>,
  data: VariantData,
): Record<string, string> {
  const next = { ...selection };
  for (const option of data.options) {
    const hasValue = option.values.some((value) => value.name === next[option.name]);
    if (hasValue) continue;
    const fallback = option.values.find((value) =>
      valueIsAvailable(data.variants, next, option.name, value.name),
    );
    if (fallback) next[option.name] = fallback.name;
  }
  return next;
}

function findVariant(
  variants: Variant[],
  options: VariantData["options"],
  selected: Record<string, string>,
): Variant | undefined {
  return variants.find((variant) =>
    options.every((option) =>
      variant.selectedOptions.some(
        (selectedOption) =>
          selectedOption.name === option.name && selectedOption.value === selected[option.name],
      ),
    ),
  );
}

function valueIsAvailable(
  variants: Variant[],
  selected: Record<string, string>,
  optionName: string,
  valueName: string,
): boolean {
  const matchesOtherSelections = (variant: Variant) =>
    variant.availableForSale &&
    variant.selectedOptions.every((option) => {
      if (option.name === optionName) return true;
      const selectedValue = selected[option.name];
      return !selectedValue || option.value === selectedValue;
    });
  const matchesCandidate = (variant: Variant) =>
    variant.selectedOptions.some(
      (option) => option.name === optionName && option.value === valueName,
    );

  // When no available variant matches the other selections, keep every option with any stock reachable so the shopper can change both axes.
  if (variants.some(matchesOtherSelections)) {
    return variants.some((variant) => matchesOtherSelections(variant) && matchesCandidate(variant));
  }
  return variants.some((variant) => variant.availableForSale && matchesCandidate(variant));
}

function optionLabel(name: string) {
  return /colou?r/i.test(name) ? "Colour" : name;
}
