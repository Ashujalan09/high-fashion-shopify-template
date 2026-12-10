"use client";

import { getShopPayButtonUrl } from "@shopify/hydrogen";
import { cn } from "cn";
import { Loader2, MinusIcon, PlusIcon } from "lucide-react";
import { useEffect, useId, useState } from "react";

import { useCartDrawer } from "@/components/cart/context";
import { useDisplayPrice } from "@/components/currency/provider";
import { flyToBag } from "@/components/motion/fly-to-bag";
import {
  NotifyMe,
  type NotifyMeProduct,
  type NotifyMeSizeOption,
} from "@/components/product-detail/notify-me";
import { Button } from "@/components/ui/button";
import type { Money } from "@/lib/money/types";
import { getProductPurchaseOptions } from "@/lib/product";
import { useProductForm } from "@/lib/product/client";
import { isSizeOption } from "@/lib/product/sizes";
import type { ProductFormVariant, SellingPlanAllocation } from "@/lib/product/types";

interface BuyButtonsProps {
  availableForSale?: boolean;
  buyWithShop?: boolean;
  fallbackVariant: ProductFormVariant | undefined;
  notifyTarget?: NotifyMeProduct;
  onAddToCart?: () => void;
  quantityPicker?: boolean;
  sizeOption?: NotifyMeSizeOption;
  submitLabel?: (variant: ProductFormVariant) => string;
}

function galleryImageUrl() {
  const image = [
    ...document.querySelectorAll<HTMLImageElement>('[data-slot="product-gallery"] img'),
  ].find((element) => element.getClientRects().length > 0);
  return image?.currentSrc || image?.src;
}

export function BuyButtons({
  availableForSale = true,
  buyWithShop = true,
  fallbackVariant,
  notifyTarget,
  onAddToCart,
  quantityPicker = false,
  sizeOption,
  submitLabel,
}: BuyButtonsProps) {
  const { formProps, pending, register, selectedVariant: storeVariant } = useProductForm();
  const selectedVariant = storeVariant ?? fallbackVariant;
  const isSelectionUnresolved = !storeVariant;
  const [isBuyingNow, setIsBuyingNow] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [purchaseOption, setPurchaseOption] = useState("");
  const [showStickyAction, setShowStickyAction] = useState(false);
  // The fly animation delays the drawer, so a second click in that window must not submit again.
  // The wrapper renders only once a variant resolves, so track it in state rather than reading a ref on mount.
  const [addToCartNode, setAddToCartNode] = useState<HTMLDivElement | null>(null);
  const formId = useId();
  const { plans, selectedPlan } = getProductPurchaseOptions(selectedVariant, purchaseOption);
  const missingRequiredPlan = Boolean(selectedVariant?.requiresSellingPlan && !selectedPlan);
  const maxQuantity = Math.max(1, Math.min(99, selectedVariant?.quantityAvailable ?? 99));
  const currentQuantity = Math.min(quantity, maxQuantity);
  const { openOverlay } = useCartDrawer();

  useEffect(() => {
    const handlePageShow = (e: PageTransitionEvent) => {
      if (e.persisted) setIsBuyingNow(false);
    };
    window.addEventListener("pageshow", handlePageShow);
    return () => window.removeEventListener("pageshow", handlePageShow);
  }, []);
  useEffect(() => {
    const target = addToCartNode;
    const section = target?.closest('[data-slot="product-detail"]');
    if (!target || !section) return;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const button = target.getBoundingClientRect();
        const detail = section.getBoundingClientRect();
        setShowStickyAction(button.bottom < 0 && detail.bottom > 0);
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [addToCartNode]);
  const selectedSize = selectedVariant?.selectedOptions.find((option) =>
    isSizeOption(option.name),
  )?.value;
  if (!selectedVariant) {
    return notifyTarget ? (
      <NotifyMe product={notifyTarget} selectedSize={selectedSize} sizeOption={sizeOption} />
    ) : null;
  }
  const requiresBundleConfiguration = selectedVariant.requiresBundleConfiguration;
  const isOutOfStock = !selectedVariant.availableForSale;
  if (isOutOfStock && notifyTarget) {
    return (
      <div className="grid gap-6">
        {plans.length > 0 ? (
          <PurchaseOptions
            disabled
            plans={plans}
            price={selectedVariant.price}
            requiresSellingPlan={selectedVariant.requiresSellingPlan}
            selectedPlan={selectedPlan}
          />
        ) : null}
        <NotifyMe product={notifyTarget} selectedSize={selectedSize} sizeOption={sizeOption} />
      </div>
    );
  }
  // Keep href while buying: removing it during the click cancels the anchor's navigation.
  const buyNowUrl = getShopPayButtonUrl({
    disabled: isSelectionUnresolved || isOutOfStock || requiresBundleConfiguration || pending,
    variants: [{ id: selectedVariant.id, quantity: currentQuantity }],
  });
  const getButtonText = () => {
    if (pending) return "Adding to cart…";
    if (isSelectionUnresolved && !fallbackVariant) return "Select size";
    if (requiresBundleConfiguration) return "Choose bundle items";
    if (missingRequiredPlan) return "Subscription unavailable";
    if (isOutOfStock) return "Out of stock";
    return submitLabel?.(selectedVariant) ?? "Add to cart";
  };
  const addToCartClassName = cn(
    "w-full justify-center disabled:opacity-100",
    isOutOfStock
      ? "h-[50px] border-ink bg-transparent text-ink hover:bg-transparent disabled:border-ink disabled:bg-transparent disabled:text-ink"
      : (isSelectionUnresolved && !fallbackVariant) || pending
        ? "h-10 disabled:bg-surface disabled:text-ink-muted"
        : "h-12",
  );
  const addToCartDisabled =
    isSelectionUnresolved ||
    isOutOfStock ||
    requiresBundleConfiguration ||
    missingRequiredPlan ||
    pending;
  return (
    <>
      <form
        id={formId}
        {...formProps({
          beforeSubmit: (event) => {
            if (
              isSelectionUnresolved ||
              isOutOfStock ||
              requiresBundleConfiguration ||
              missingRequiredPlan ||
              pending
            ) {
              event.preventDefault();
              return;
            }
            // Disabling the submitter before React re-renders closes the double-click window during the fly.
            const submitter = event.submitter instanceof HTMLButtonElement ? event.submitter : null;
            if (submitter) submitter.disabled = true;
            onAddToCart?.();
            // The bag opens after the thumbnail lands, because the drawer covers the header bag.
            void flyToBag(submitter, galleryImageUrl())
              .then(openOverlay)
              .finally(() => {
                if (submitter) submitter.disabled = false;
              });
          },
        })}
        className="grid gap-6"
      >
        <PurchaseOptions
          disabled={pending || isSelectionUnresolved}
          onSelect={setPurchaseOption}
          plans={plans}
          price={selectedVariant.price}
          requiresSellingPlan={selectedVariant.requiresSellingPlan}
          selectedPlan={selectedPlan}
        />
        <input type="hidden" name="sellingPlanId" value={selectedPlan?.sellingPlan.id ?? ""} />
        <input type="hidden" {...register("merchandiseId", {})} />
        <input type="hidden" {...register("quantity", { value: currentQuantity })} />
        {quantityPicker ? (
          <div className="flex items-center justify-between gap-4">
            <span className="type-control text-ink">Quantity</span>
            <div
              aria-label="Item quantity"
              className="grid h-10 w-30 shrink-0 grid-cols-[2.5rem_2rem_2.5rem] border border-rule"
              role="group"
            >
              <button
                type="button"
                aria-label="Decrease quantity"
                className="focus-ring flex h-10 cursor-pointer items-center justify-center p-0 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={currentQuantity === 1}
                onClick={() => setQuantity(Math.max(1, currentQuantity - 1))}
              >
                <MinusIcon className="size-3 shrink-0" />
              </button>
              <span
                aria-live="polite"
                className="type-control flex h-10 items-center justify-center tabular-nums"
                role="status"
              >
                {currentQuantity}
              </span>
              <button
                type="button"
                aria-label={
                  currentQuantity >= maxQuantity
                    ? `Only ${maxQuantity} available`
                    : "Increase quantity"
                }
                className="focus-ring flex h-10 cursor-pointer items-center justify-center p-0 disabled:cursor-not-allowed disabled:opacity-50"
                disabled={currentQuantity >= maxQuantity}
                onClick={() => setQuantity(Math.min(maxQuantity, currentQuantity + 1))}
              >
                <PlusIcon className="size-3 shrink-0" />
              </button>
            </div>
          </div>
        ) : null}
        <div ref={setAddToCartNode}>
          <Button
            {...register("addToCart", {})}
            data-selection-unresolved={isSelectionUnresolved && !pending}
            disabled={addToCartDisabled}
            className={addToCartClassName}
          >
            {getButtonText()}
          </Button>
        </div>
        {buyWithShop && !selectedPlan && !selectedVariant.requiresSellingPlan ? (
          <a
            aria-busy={isBuyingNow || undefined}
            aria-disabled={buyNowUrl ? undefined : true}
            aria-label="Buy it now"
            className={cn(
              "type-control flex h-10 w-full cursor-pointer items-center justify-center bg-ink px-4 text-inverse transition-[opacity,scale] duration-(--motion-base) ease-(--ease-standard) hover:opacity-80 active:scale-97 active:duration-(--motion-fast) motion-reduce:active:scale-100 aria-busy:pointer-events-none aria-disabled:cursor-not-allowed aria-disabled:opacity-50 data-[selection-unresolved=true]:aria-disabled:opacity-100",
              !availableForSale && "invisible",
            )}
            data-selection-unresolved={isSelectionUnresolved}
            href={buyNowUrl ?? undefined}
            onClick={(event) => {
              if (!buyNowUrl || isBuyingNow) {
                event.preventDefault();
                return;
              }
              setIsBuyingNow(true);
            }}
            rel="nofollow"
          >
            {isBuyingNow ? <Loader2 className="size-4 animate-spin" /> : <span>Buy it now</span>}
          </a>
        ) : null}
      </form>
      {showStickyAction ? (
        <div
          className="fixed inset-x-0 bottom-0 z-(--z-mega) border-t border-rule bg-paper p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] desktop:hidden"
          data-slot="sticky-add-to-cart"
        >
          <Button
            className={addToCartClassName}
            disabled={addToCartDisabled}
            form={formId}
            type="submit"
          >
            {getButtonText()}
          </Button>
        </div>
      ) : null}
    </>
  );
}

interface PurchaseOptionsProps {
  disabled?: boolean;
  onSelect?: (id: string) => void;
  plans: SellingPlanAllocation[];
  price: Money;
  requiresSellingPlan: boolean;
  selectedPlan: SellingPlanAllocation | undefined;
}

export function PurchaseOptions({
  disabled = false,
  onSelect,
  plans,
  price,
  requiresSellingPlan,
  selectedPlan,
}: PurchaseOptionsProps) {
  const purchaseOptionId = useId();
  const format = useDisplayPrice();
  if (plans.length === 0) return null;

  return (
    <fieldset className="grid gap-2.5" disabled={disabled}>
      <legend className="type-h4 pb-2.5">Purchase options</legend>
      {[
        ...(!requiresSellingPlan ? [{ id: "", name: "One-time purchase", price }] : []),
        ...plans.map((allocation) => ({
          id: allocation.sellingPlan.id,
          name: allocation.sellingPlan.name,
          price: allocation.price,
        })),
      ].map((option) => (
        <label
          key={option.id}
          className="type-body-sm flex min-h-9 cursor-pointer items-center gap-2.5 border border-rule p-4 has-checked:border-ink has-disabled:cursor-not-allowed has-disabled:opacity-50"
        >
          <input
            type="radio"
            name={purchaseOptionId}
            value={option.id}
            checked={(selectedPlan?.sellingPlan.id ?? "") === option.id}
            onChange={onSelect ? () => onSelect(option.id) : undefined}
            readOnly={!onSelect}
            className="size-4 cursor-pointer accent-ink disabled:cursor-not-allowed"
          />
          <span className="flex flex-1 flex-wrap items-center justify-between gap-2.5">
            <span>{option.name}</span>
            <span className="tabular-nums">{format(option.price)}</span>
          </span>
        </label>
      ))}
      {selectedPlan ? (
        <p className="type-body-sm text-ink-muted">
          Recurring purchase.{" "}
          {selectedPlan.sellingPlan.description || "Subscription details are shown at checkout."}
        </p>
      ) : null}
    </fieldset>
  );
}
