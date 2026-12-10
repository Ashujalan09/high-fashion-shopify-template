import { mergeProps } from "@base-ui/react/merge-props";
import { useRender } from "@base-ui/react/use-render";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "cn";

const buttonVariants = cva(
  "type-control inline-flex h-10 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-control border border-transparent px-5 transition-[color,background-color,border-color,scale] duration-(--motion-base) ease-(--ease-standard) not-disabled:active:scale-97 not-disabled:active:duration-(--motion-fast) motion-reduce:active:scale-100 focus-ring disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-ink text-inverse hover:bg-ink/80",
        destructive: "border-error-rule bg-error-soft text-error-rule hover:bg-error/10",
        emphasis: "bg-ink-strong text-inverse hover:bg-ink-strong/80",
        ghost: "text-ink hover:bg-surface",
        link: "h-auto border-0 bg-transparent p-0 text-ink underline underline-offset-4 hover:opacity-80",
        outline: "border-ink bg-paper text-ink hover:bg-surface",
        outlineStrong: "border-ink-strong bg-paper text-ink hover:bg-surface",
        overlay: "border-paper bg-transparent text-paper hover:bg-paper/10",
        secondary: "bg-surface text-ink hover:bg-rule",
      },
      size: {
        default: "h-10 px-5",
        icon: "size-10 p-0",
        "icon-lg": "size-11 p-0",
        "icon-sm": "size-9 p-0",
        lg: "h-11 px-6",
        sm: "h-10 px-4",
        xl: "h-12 px-6",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

interface ButtonProps
  extends useRender.ComponentProps<"button">, VariantProps<typeof buttonVariants> {}

function Button({ className, render, size, variant, ...props }: ButtonProps) {
  return useRender({
    defaultTagName: "button",
    render,
    state: { slot: "button" },
    props: mergeProps<"button">(
      { className: cn(buttonVariants({ variant, size, className })) },
      props,
    ),
  });
}

export { Button };
