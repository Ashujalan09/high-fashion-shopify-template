"use client";

import { createContext, type ReactNode, useContext } from "react";

import { useCardView } from "@/lib/collections/client";
import type { CardView } from "@/lib/collections/types";

const CardViewContext = createContext<CardView>("model");

// One subscription per grid: cards read the view from context instead of each listening for the change event.
export function CardViewProvider({ children }: { children: ReactNode }) {
  const view = useCardView();
  return <CardViewContext value={view}>{children}</CardViewContext>;
}

export function useCardViewValue() {
  return useContext(CardViewContext);
}
