"use client";

import type { CartLine as HydrogenCartLine } from "@shopify/hydrogen";
import { HeartIcon, Trash2Icon } from "lucide-react";
import Image from "next/image";

import { Price } from "@/components/product/price";
import { ImagePlaceholder } from "@/components/ui/image-placeholder";
import { Link } from "@/components/ui/link";
import { useCart } from "@/lib/cart/client";
import { cartLineImageUrl, cartLineProductCard } from "@/lib/cart/index";
import type { CartLine } from "@/lib/cart/types";
import { saveWishlistProduct, useIsWishlisted } from "@/lib/wishlist/client";

import { CartLineForm } from "./line-form";
import { useCartRemoval } from "./removals";
import { CartLineVariantEditor } from "./variant-editor";
import { CartWarnings } from "./warnings";

interface CartLineItemsProps {
  lines: CartLine[];
}

export function CartLineItems({ lines }: CartLineItemsProps) {
  const keys = getLineRowKeys(lines);
  return (
    <ul aria-label="Bag items" className="grid min-w-0 gap-8">
      {lines.map((line, index) => (
        <CartLineItem item={line} key={keys[index]} priority={index === 0 && line.quantity > 0} />
      ))}
    </ul>
  );
}

// Shopify replaces a new line's `optimistic:` ID on confirmation, so rows key by the identity Hydrogen matches lines on.
function getLineRowKeys(lines: CartLine[]) {
  const keys = lines.map((line) =>
    JSON.stringify([
      line.merchandise?.id ?? line.id,
      line.sellingPlanAllocation?.sellingPlan.id ?? null,
      (line.attributes ?? []).map(({ key, value }) => JSON.stringify([key, value])).sort(),
    ]),
  );
  return keys.map((key, index) =>
    keys.indexOf(key) === keys.lastIndexOf(key) ? key : lines[index].id,
  );
}

interface CartLineItemProps {
  item: CartLine;
  priority?: boolean;
}

function CartLineItem({ item, priority }: CartLineItemProps) {
  const isPending = useCart((state) => state.pending.lines.has(item.id));
  const { announceRemoval } = useCartRemoval();
  const { cost, merchandise, quantity } = item;
  const instructions = "instructions" in item ? item.instructions : undefined;
  const canUpdateQuantity = !(
    instructions &&
    typeof instructions === "object" &&
    "canUpdateQuantity" in instructions &&
    instructions.canUpdateQuantity === false
  );
  const canRemove = !(
    instructions &&
    typeof instructions === "object" &&
    "canRemove" in instructions &&
    instructions.canRemove === false
  );
  const isOutOfStock = quantity <= 0 || !canUpdateQuantity;
  const maxQuantity = Math.max(1, Math.min(99, merchandise?.quantityAvailable ?? 99));
  const isAtStockLimit = !isOutOfStock && quantity >= maxQuantity && maxQuantity < 99;
  const components = (item as HydrogenCartLine).lineComponents ?? [];
  const isOptimistic = item.id.startsWith("optimistic:");
  const amount = quantity > 0 ? cost.totalAmount.amount : cost.amountPerQuantity.amount;
  const currencyCode =
    quantity > 0 ? cost.totalAmount.currencyCode : cost.amountPerQuantity.currencyCode;
  const canShowPrice = Boolean(currencyCode) && amount !== "";
  const productTitle = merchandise?.product.title || "Bag item";
  const canEditVariant = typeof merchandise?.product.id === "string";
  const wishlistProduct = cartLineProductCard(item);
  const isWishlisted = useIsWishlisted(
    wishlistProduct?.id ?? "",
    merchandise?.selectedOptions ?? [],
  );
  const saveToWishlist = () => {
    if (!wishlistProduct) return;
    saveWishlistProduct(wishlistProduct, merchandise?.selectedOptions ?? []);
  };
  const optionValues = (merchandise?.selectedOptions ?? []).filter(
    (option) => option.value !== "Default Title",
  );
  const colourOption = optionValues.find((option) => /colou?r/i.test(option.name));
  const sizeOption = optionValues.find((option) => /size/i.test(option.name));
  const displayOptions = [
    ...(sizeOption ? [sizeOption] : []),
    ...(colourOption ? [colourOption] : []),
    ...optionValues.filter((option) => option !== sizeOption && option !== colourOption),
  ].map((option) => ({
    label: option === colourOption ? "Colour" : option === sizeOption ? "Size" : option.name,
    value: option.value,
  }));
  const variantLabel = optionValues.map((option) => option.value).join(" · ");
  const lineName = variantLabel ? `${productTitle}, ${variantLabel}` : productTitle;
  const href = merchandise?.product.handle ? `/products/${merchandise.product.handle}` : undefined;
  const image = merchandise?.image;
  const imageContent = image?.url ? (
    <Image
      alt={image.altText || productTitle}
      className="object-cover"
      fill
      fetchPriority={priority ? "high" : undefined}
      sizes="123px"
      src={cartLineImageUrl(image)}
    />
  ) : (
    <ImagePlaceholder className="size-full" />
  );
  const imageClass = "relative h-[191px] w-[123px] shrink-0 self-start overflow-hidden bg-surface";

  return (
    <li
      aria-busy={isPending || undefined}
      aria-label={lineName}
      className="flex min-w-0 gap-6 transition-opacity data-[pending=true]:opacity-60"
      data-pending={isPending || undefined}
    >
      {href ? (
        <Link
          aria-label={`View ${productTitle}`}
          className={`${imageClass} focus-ring`}
          href={href}
        >
          {imageContent}
        </Link>
      ) : (
        <div className={imageClass}>{imageContent}</div>
      )}
      <CartLineForm
        className="flex min-w-0 flex-1 flex-col gap-4 self-start py-6"
        lineId={item.id}
        maxQuantity={maxQuantity}
        minQuantity={1}
      >
        {(register) => (
          <>
            <div className="flex items-start justify-between gap-4">
              <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2">
                {href ? (
                  <Link
                    className="focus-ring -my-2.5 flex min-h-9 min-w-0 items-center"
                    href={href}
                  >
                    <h3 className="type-meta-semibold line-clamp-2">{productTitle}</h3>
                  </Link>
                ) : (
                  <h3 className="type-meta-semibold -my-2.5 flex min-h-9 items-center">
                    {productTitle}
                  </h3>
                )}
                {displayOptions.length ? (
                  <p className="type-label text-ink">
                    {displayOptions.map((option, index) => (
                      <span className="whitespace-nowrap" key={`${option.label}:${option.value}`}>
                        {index > 0 ? <span aria-hidden="true"> · </span> : null}
                        <span className="text-ink-muted">{option.label}:</span> {option.value}
                      </span>
                    ))}
                  </p>
                ) : null}
                <div className="type-label hidden tabular-nums text-ink desktop:block">
                  {canShowPrice ? (
                    <Price
                      amount={amount}
                      className={
                        isOutOfStock ? "type-label text-ink-muted line-through" : "type-label"
                      }
                      currencyCode={currencyCode}
                    />
                  ) : (
                    <span className="text-ink-muted">Updating…</span>
                  )}
                </div>
                {item.sellingPlanAllocation ? (
                  <p className="type-label text-ink-muted">
                    {item.sellingPlanAllocation.sellingPlan.name || "Subscription"}
                  </p>
                ) : null}
                {components.length ? (
                  <div className="grid gap-1">
                    <p className="type-label text-ink-muted">Bundle includes</p>
                    <ul className="grid gap-0.5">
                      {components.map((component) => (
                        <li
                          className="type-label flex items-center gap-1.5 text-ink-muted"
                          key={component.id}
                        >
                          <span className="truncate">
                            {component.merchandise?.product.title || "Bundle item"}
                          </span>
                          {component.quantity > 1 ? <span>×{component.quantity}</span> : null}
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {isOutOfStock ? (
                  <div className="grid gap-2">
                    <p className="type-control text-error-rule">Out of stock</p>
                    <p className="type-label text-ink-muted">This size is no longer available.</p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                      {href ? (
                        <Link
                          className="type-label focus-ring w-fit underline underline-offset-4"
                          href={href}
                        >
                          Choose another size
                        </Link>
                      ) : null}
                      <Link
                        className="type-label focus-ring w-fit underline underline-offset-4"
                        href="/pages/contact-us"
                      >
                        Ask about this item
                      </Link>
                      {wishlistProduct ? (
                        isWishlisted ? (
                          <span className="type-label text-ink-muted">Saved to wishlist</span>
                        ) : (
                          <button
                            className="type-label focus-ring w-fit cursor-pointer underline underline-offset-4"
                            onClick={saveToWishlist}
                            type="button"
                          >
                            Save to wishlist
                          </button>
                        )
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </div>
              {canRemove ? (
                <div className="flex shrink-0 items-start gap-2">
                  {canEditVariant ? <CartLineVariantEditor label={lineName} line={item} /> : null}
                  {wishlistProduct && !isOutOfStock ? (
                    <button
                      {...register("remove")}
                      aria-label={`Move ${lineName} to wishlist`}
                      className="focus-ring hidden min-h-9 min-w-9 cursor-pointer items-start justify-center px-0 text-ink transition-colors tablet:flex hover:text-ink-muted disabled:cursor-not-allowed disabled:opacity-40"
                      disabled={isOptimistic}
                      onClick={() => {
                        saveToWishlist();
                        announceRemoval(item, { movedToWishlist: true });
                      }}
                      type="submit"
                    >
                      <span className="type-meta-bold hidden desktop:inline">wishlist</span>
                      <HeartIcon
                        aria-hidden="true"
                        className="size-4 desktop:hidden"
                        strokeWidth={1.25}
                      />
                    </button>
                  ) : null}
                  <button
                    {...register("remove")}
                    aria-label={`Remove ${lineName}`}
                    className="focus-ring flex min-h-9 min-w-9 shrink-0 cursor-pointer items-start justify-center px-0 text-ink transition-colors hover:text-ink-muted disabled:cursor-not-allowed disabled:opacity-40"
                    disabled={isOptimistic}
                    onClick={() => announceRemoval(item)}
                    type="submit"
                  >
                    <span className="type-meta-bold hidden desktop:inline">remove</span>
                    <Trash2Icon
                      aria-hidden="true"
                      className="size-4 desktop:hidden"
                      strokeWidth={1.25}
                    />
                  </button>
                </div>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
              {isOutOfStock ? null : (
                <div className="grid gap-1">
                  <div aria-label="Item quantity" className="flex items-center" role="group">
                    <button
                      {...(quantity <= 1 ? register("remove") : register("decrease"))}
                      aria-label={
                        quantity <= 1
                          ? `Remove ${lineName} with the minus control`
                          : `Decrease quantity: ${lineName}`
                      }
                      className="type-body focus-ring flex size-9 cursor-pointer items-center justify-center disabled:cursor-not-allowed disabled:opacity-40"
                      disabled={isOptimistic}
                      onClick={quantity <= 1 ? () => announceRemoval(item) : undefined}
                      type="submit"
                    >
                      -
                    </button>
                    <input
                      key={quantity}
                      {...register("quantity", { interactive: true, value: quantity })}
                      aria-label={`Quantity: ${lineName}`}
                      className="type-body h-9 w-8 bg-transparent text-center tabular-nums focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink disabled:cursor-not-allowed"
                      disabled={isOptimistic}
                      max={maxQuantity}
                      min={1}
                    />
                    <button
                      {...register("increase")}
                      aria-label={`Increase quantity: ${lineName}`}
                      className="type-body focus-ring flex size-9 cursor-pointer items-center justify-center disabled:cursor-not-allowed disabled:opacity-40"
                      disabled={isOptimistic || isAtStockLimit}
                      type="submit"
                    >
                      +
                    </button>
                  </div>
                  {isAtStockLimit ? (
                    <p aria-live="polite" className="type-label text-ink-muted">
                      Only {maxQuantity} available
                    </p>
                  ) : null}
                </div>
              )}
              <div className="type-label tabular-nums text-ink desktop:hidden">
                {canShowPrice ? (
                  <Price
                    amount={amount}
                    className={
                      isOutOfStock ? "type-label text-ink-muted line-through" : "type-label"
                    }
                    currencyCode={currencyCode}
                  />
                ) : (
                  <span className="text-ink-muted">Updating…</span>
                )}
              </div>
            </div>
            <CartWarnings lineId={item.id} />
          </>
        )}
      </CartLineForm>
    </li>
  );
}
