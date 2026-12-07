"use server";

import { z } from "zod";

import { shopConfig } from "@/lib/config";
import type { ContactMessageFieldErrors, ContactMessageResult } from "@/lib/contact/types";

const CONTACT_MESSAGE_INPUT = z.strictObject({
  email: z.email().max(254),
  message: z.string().trim().min(1).max(4000),
  name: z.string().trim().min(1).max(120),
  orderReference: z.string().trim().max(64).optional(),
  phone: z.string().trim().max(32).optional(),
  source: z.enum(["contact", "support"]),
  topic: z.string().trim().max(120).optional(),
});

function formValue(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

export async function submitContactMessageAction(
  _previous: ContactMessageResult | null,
  formData: FormData,
): Promise<ContactMessageResult> {
  const parsed = CONTACT_MESSAGE_INPUT.safeParse({
    email: formValue(formData, "email"),
    message: formValue(formData, "message"),
    name: formValue(formData, "name"),
    orderReference: formValue(formData, "orderReference") || undefined,
    phone: formValue(formData, "phone") || undefined,
    source: formValue(formData, "source"),
    topic: formValue(formData, "topic") || undefined,
  });

  if (!parsed.success) {
    const fieldErrors: ContactMessageFieldErrors = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (field === "email" || field === "message" || field === "name") {
        fieldErrors[field] ??=
          field === "email"
            ? "Enter a valid email address."
            : field === "message"
              ? "Enter a message."
              : "Enter your name.";
      }
    }
    return { fieldErrors, status: "invalid" };
  }

  const { email, message, name, orderReference, phone, source, topic } = parsed.data;
  const lines = [`Name: ${name}`, `Email: ${email}`];
  if (phone) lines.push(`Phone: ${phone}`);
  if (topic) lines.push(`Topic: ${topic}`);
  if (orderReference) lines.push(`Order reference: ${orderReference}`);
  lines.push("", message);

  const subject =
    source === "support" ? `Support request: ${topic ?? "General"}` : "Contact request";

  // TODO(handle): replace the mailto handoff with the chosen support transport; see docs/STUBS.md.
  return {
    mailto: `mailto:${shopConfig.site.contact.email}?subject=${encodeURIComponent(
      subject,
    )}&body=${encodeURIComponent(lines.join("\n"))}`,
    status: "ready",
  };
}
