import { cn } from "cn";
import type { ComponentProps } from "react";

import { isColorOption } from "@/lib/product";
import { isSizeOption } from "@/lib/product/sizes";
import type { OptionGroupState } from "@/lib/product/types";

import { ColorPicker } from "./color-picker";
import { OptionPicker } from "./option-picker";

interface ProductInfoOptionsProps extends ComponentProps<"div"> {
  compact?: boolean;
  hideImages?: boolean;
  lowStockLabel?: string | null;
  onSelectValue?: (optionName: string, value: string) => void;
  options: OptionGroupState[];
  sizeGuideCategory?: string;
}

function ProductInfoOptions({
  compact = false,
  hideImages,
  lowStockLabel,
  onSelectValue,
  options,
  sizeGuideCategory,
  className,
  ...props
}: ProductInfoOptionsProps) {
  // Shopify emits a synthetic Title/Default Title option for products with no variant axes — hide it.
  const isShopifyDefaultOption = (opt: OptionGroupState) =>
    opt.name === "Title" && opt.values.length === 1 && opt.values[0]?.name === "Default Title";
  const isSingleValueOption = (opt: OptionGroupState) => opt.values.length === 1;
  const renderable = options.filter((opt) => !isShopifyDefaultOption(opt));
  if (renderable.length === 0) return null;

  const colorOptions = renderable.filter(isColorOption);
  const singleValueOptions = renderable.filter(
    (opt) => !isColorOption(opt) && isSingleValueOption(opt),
  );
  const otherOptions = renderable.filter((opt) => !isColorOption(opt) && !isSingleValueOption(opt));
  return (
    <div data-slot="product-info-options" className={className} {...props}>
      <div className={cn("grid", compact ? "gap-2.5" : "gap-6 desktop:gap-8")}>
        {singleValueOptions.map((option) => (
          <p key={option.name} className="type-h4 text-ink-muted">
            {option.name}: <span className="text-ink">{option.values[0]?.name}</span>
          </p>
        ))}

        {colorOptions.map((option) => (
          <ColorPicker
            key={option.name}
            hideImages={hideImages}
            onSelectValue={onSelectValue}
            option={option}
          />
        ))}

        {otherOptions.map((option) => (
          <OptionPicker
            compact={compact}
            footnote={isSizeOption(option.name) ? lowStockLabel : null}
            key={option.name}
            onSelectValue={onSelectValue}
            option={option}
            sizeGuideCategory={sizeGuideCategory}
          />
        ))}
      </div>
    </div>
  );
}

export { ProductInfoOptions };
