import { type ReactNode, ViewTransition } from "react";

interface MorphProps {
  children: ReactNode;
  name?: string;
}

// Always wrapped, so a name that arrives after hydration does not remount the media; `share` must stay beside `default="none"` or the pair stops morphing.
export function Morph({ children, name }: MorphProps) {
  return (
    <ViewTransition default="none" name={name} share={name ? "morph" : "none"}>
      {children}
    </ViewTransition>
  );
}
