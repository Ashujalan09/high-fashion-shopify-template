"use server";

import { unstable_rethrow } from "next/navigation";
import { z } from "zod";

import { isOrderCancellationAvailable } from "@/lib/orders";
import type {
  OrderCancellationResult,
  OrderLookupFieldErrors,
  OrderLookupResult,
} from "@/lib/orders/types";
import {
  fetchCustomerOrder,
  requestCustomerOrderCancellation,
} from "@/lib/shopify/operations/customer/server";

const cancellationSchema = z.strictObject({
  orderId: z.string().trim().min(1).max(255),
});

const lookupSchema = z.strictObject({
  email: z.email().max(254),
  orderReference: z.string().trim().min(1).max(64),
});

function formValue(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export async function cancelOrderAction(input: {
  orderId: string;
}): Promise<OrderCancellationResult> {
  const parsed = cancellationSchema.safeParse(input);
  if (!parsed.success) return { status: "unavailable" };

  try {
    const order = await fetchCustomerOrder(parsed.data.orderId);
    if (!order || !isOrderCancellationAvailable(order)) return { status: "unavailable" };

    const result = await requestCustomerOrderCancellation(order.id, order.editableLineItems);
    if (result.errors.length > 0 || !result.requestId) {
      return {
        status: "error",
        message: "We could not start this cancellation. Try again, or contact support.",
      };
    }

    return { status: "requested" };
  } catch (error) {
    unstable_rethrow(error);
    console.error("orders.cancellation.failed", error);
    return {
      status: "error",
      message: "We could not reach Shopify. Try again in a moment.",
    };
  }
}

export async function lookupOrderAction(
  _previous: OrderLookupResult | null,
  formData: FormData,
): Promise<OrderLookupResult> {
  const parsed = lookupSchema.safeParse({
    email: formValue(formData, "email"),
    orderReference: formValue(formData, "orderReference"),
  });

  if (!parsed.success) {
    const fieldErrors: OrderLookupFieldErrors = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (field === "email" || field === "orderReference") {
        fieldErrors[field] ??=
          field === "email" ? "Enter a valid email address." : "Enter your order reference.";
      }
    }
    return { fieldErrors, status: "invalid" };
  }

  return { status: "unavailable" };
}
