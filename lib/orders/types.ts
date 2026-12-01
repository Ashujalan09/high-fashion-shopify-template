import type { OrderShipmentTracking } from "@/lib/customer/types";

export type OrderStage = "cancelled" | "delivered" | "dispatched" | "packed" | "processing";

export type TrackingStepState = "complete" | "current" | "upcoming";

export interface TrackingStep {
  label: string;
  state: TrackingStepState;
  sublabel: string;
}

export type CancellationRefundKind =
  | "card"
  | "gift-card"
  | "manual"
  | "mixed"
  | "none"
  | "outstanding"
  | "wallet";

export interface CancellationRefund {
  cta: string;
  destination: string;
  kind: CancellationRefundKind;
  note: string;
  timing: string | null;
}

export type OrderCancellation =
  | { status: "available"; refund: CancellationRefund }
  | { status: "cancelled" }
  | { status: "closed" }
  | { status: "declined" }
  | { status: "pending" }
  | { status: "resolved" };

export interface OrderTrackingView {
  cancellation: OrderCancellation;
  stage: OrderStage;
  statusDetail: string;
  statusTitle: string;
  steps: TrackingStep[];
  tracking: OrderShipmentTracking[];
}

export type OrderCancellationResult =
  | { status: "requested" }
  | { status: "error"; message: string }
  | { status: "unavailable" };

export interface OrderLookupFieldErrors {
  email?: string;
  orderReference?: string;
}

export type OrderLookupResult =
  | { fieldErrors: OrderLookupFieldErrors; status: "invalid" }
  | { status: "unavailable" };
