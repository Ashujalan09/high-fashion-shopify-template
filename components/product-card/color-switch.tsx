"use client";

import {
  type ComponentProps,
  createContext,
  type CSSProperties,
  type ReactNode,
  useContext,
  useState,
} from "react";

import { Link } from "@/components/ui/link";

interface ColorSwitchValue {
  select: (name: string) => void;
  selected: string;
}

const ColorSwitchContext = createContext<ColorSwitchValue | null>(null);

export function ColorSwitchProvider({
  children,
  initialColor,
}: {
  children: ReactNode;
  initialColor: string;
}) {
  const [selected, select] = useState(initialColor);
  return <ColorSwitchContext value={{ select, selected }}>{children}</ColorSwitchContext>;
}

export function useSelectedColor(): string | undefined {
  return useContext(ColorSwitchContext)?.selected;
}

export function SelectedColorName({ fallback }: { fallback: string }) {
  return useSelectedColor() ?? fallback;
}

interface SelectedColorNoteProps {
  className?: string;
  fallback?: string;
  notes: Record<string, string | undefined>;
}

export function SelectedColorNote({ className, fallback, notes }: SelectedColorNoteProps) {
  const selected = useSelectedColor();
  const note = selected && selected in notes ? notes[selected] : fallback;
  return note ? <p className={className}>{note}</p> : null;
}

interface SelectedColorLinkProps extends Omit<ComponentProps<typeof Link>, "href"> {
  fallbackHref: string;
  hrefs: Record<string, string>;
}

export function SelectedColorLink({ fallbackHref, hrefs, ...props }: SelectedColorLinkProps) {
  const selected = useSelectedColor();
  return <Link {...props} href={(selected && hrefs[selected]) || fallbackHref} />;
}

interface ColorSwatchButtonsProps {
  colors: Array<{ available: boolean; name: string; style?: CSSProperties }>;
  moreCount: number;
  moreHref: string;
  title: string;
}

export function ColorSwatchButtons({
  colors,
  moreCount,
  moreHref,
  title,
}: ColorSwatchButtonsProps) {
  const context = useContext(ColorSwitchContext);
  if (!context) return null;
  const { select, selected } = context;

  return (
    <div
      aria-label={`Colours for ${title}`}
      className="flex flex-col items-center gap-1.5"
      role="group"
    >
      {colors.map((color) => (
        <button
          aria-label={color.available ? color.name : `${color.name}, sold out`}
          aria-pressed={selected === color.name}
          className="group/swatch focus-ring relative flex size-3 cursor-pointer items-center justify-center before:absolute before:-inset-2 before:content-[''] disabled:cursor-not-allowed"
          data-selected={selected === color.name}
          disabled={!color.available}
          key={color.name}
          onClick={() => select(color.name)}
          onPointerEnter={(event) => {
            if (color.available && event.pointerType === "mouse") select(color.name);
          }}
          type="button"
        >
          <span
            className="size-3 ring-1 ring-ink/15 outline-offset-2 group-disabled/swatch:opacity-40 group-data-[selected=true]/swatch:outline group-data-[selected=true]/swatch:outline-1 group-data-[selected=true]/swatch:outline-ink"
            style={color.style}
          />
        </button>
      ))}
      {moreCount > 0 ? (
        <Link
          aria-label={`${moreCount} more colours for ${title}`}
          className="type-label focus-ring flex min-h-9 min-w-9 items-center justify-center bg-paper/85 px-2 text-ink-strong"
          href={moreHref}
          prefetch={false}
        >
          +{moreCount}
        </Link>
      ) : null}
    </div>
  );
}
