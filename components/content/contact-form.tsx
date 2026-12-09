"use client";

import { useActionState, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link } from "@/components/ui/link";
import { Textarea } from "@/components/ui/textarea";
import { shopConfig } from "@/lib/config";
import { submitContactMessageAction } from "@/lib/contact/action";
import type { ContactMessageResult } from "@/lib/contact/types";

const FIELD_CLASS = "type-body border-0 border-b border-input px-0";
const INITIAL_STATE: ContactMessageResult | null = null;

interface ContactValues {
  email: string;
  message: string;
  name: string;
  orderReference: string;
  phone: string;
}

const INITIAL_VALUES: ContactValues = {
  email: "",
  message: "",
  name: "",
  orderReference: "",
  phone: "",
};

export function ContactForm() {
  const [state, formAction, pending] = useActionState(submitContactMessageAction, INITIAL_STATE);
  const [values, setValues] = useState(INITIAL_VALUES);
  const [compose, setCompose] = useState(false);
  const errorRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const statusRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (state?.status === "invalid") errorRef.current?.focus();
    if (state?.status === "ready" && !compose && !pending) statusRef.current?.focus();
  }, [compose, pending, state]);

  function update(field: keyof ContactValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  function writeAnother() {
    setCompose(true);
    nameRef.current?.focus();
  }

  if (state?.status === "ready" && !compose && !pending) {
    return (
      <div
        className="focus-ring grid gap-4 border border-rule p-6"
        ref={statusRef}
        role="status"
        tabIndex={-1}
      >
        <p className="type-h4 text-ink">Your message is ready</p>
        <p className="type-body-sm text-ink-muted">
          Continue in your email app to send it. If your email app does not open, write to{" "}
          <Link
            className="focus-ring text-ink underline decoration-ink underline-offset-4"
            href={`mailto:${shopConfig.site.contact.email}`}
          >
            {shopConfig.site.contact.email}
          </Link>
          .
        </p>
        <div className="grid gap-3">
          <Button render={<a href={state.mailto} />} size="lg">
            Open in email
          </Button>
          <Button onClick={writeAnother} size="lg" variant="outline">
            Write another message
          </Button>
        </div>
      </div>
    );
  }

  const fieldErrors = state?.status === "invalid" ? state.fieldErrors : {};

  return (
    <form action={formAction} className="grid gap-6" onSubmit={() => setCompose(false)}>
      <input name="source" type="hidden" value="contact" />
      {state?.status === "invalid" ? (
        <div
          className="type-body-sm border border-error-rule bg-error-soft p-3 text-error-rule"
          ref={errorRef}
          role="alert"
          tabIndex={-1}
        >
          Check the highlighted fields and try again.
        </div>
      ) : null}
      <div className="grid gap-6 tablet:grid-cols-2">
        <div className="grid gap-2">
          <Label className="type-label" htmlFor="contact-name">
            Name <span aria-hidden="true">*</span>
          </Label>
          <Input
            aria-describedby={fieldErrors.name ? "contact-name-error" : undefined}
            aria-invalid={Boolean(fieldErrors.name)}
            autoComplete="name"
            className={FIELD_CLASS}
            id="contact-name"
            maxLength={120}
            name="name"
            onChange={(event) => update("name", event.target.value)}
            ref={nameRef}
            required
            value={values.name}
          />
          {fieldErrors.name ? (
            <p className="type-body-sm text-error-rule" id="contact-name-error" role="alert">
              {fieldErrors.name}
            </p>
          ) : null}
        </div>
        <div className="grid gap-2">
          <Label className="type-label" htmlFor="contact-email">
            Email <span aria-hidden="true">*</span>
          </Label>
          <Input
            aria-describedby={fieldErrors.email ? "contact-email-error" : undefined}
            aria-invalid={Boolean(fieldErrors.email)}
            autoComplete="email"
            className={FIELD_CLASS}
            id="contact-email"
            maxLength={254}
            name="email"
            onChange={(event) => update("email", event.target.value)}
            required
            type="email"
            value={values.email}
          />
          {fieldErrors.email ? (
            <p className="type-body-sm text-error-rule" id="contact-email-error" role="alert">
              {fieldErrors.email}
            </p>
          ) : null}
        </div>
        <div className="grid gap-2">
          <Label className="type-label" htmlFor="contact-phone">
            Phone
          </Label>
          <Input
            autoComplete="tel"
            className={FIELD_CLASS}
            id="contact-phone"
            maxLength={32}
            name="phone"
            onChange={(event) => update("phone", event.target.value)}
            type="tel"
            value={values.phone}
          />
        </div>
        <div className="grid gap-2">
          <Label className="type-label" htmlFor="contact-order">
            Order number
          </Label>
          <Input
            className={FIELD_CLASS}
            id="contact-order"
            maxLength={64}
            name="orderReference"
            onChange={(event) => update("orderReference", event.target.value)}
            value={values.orderReference}
          />
        </div>
      </div>
      <div className="grid gap-2">
        <Label className="type-label" htmlFor="contact-message">
          Message <span aria-hidden="true">*</span>
        </Label>
        <Textarea
          aria-describedby={fieldErrors.message ? "contact-message-error" : undefined}
          aria-invalid={Boolean(fieldErrors.message)}
          className="type-body min-h-28 border-0 border-b border-input px-0"
          id="contact-message"
          maxLength={4000}
          name="message"
          onChange={(event) => update("message", event.target.value)}
          required
          value={values.message}
        />
        {fieldErrors.message ? (
          <p className="type-body-sm text-error-rule" id="contact-message-error" role="alert">
            {fieldErrors.message}
          </p>
        ) : null}
      </div>
      <Button className="w-fit" disabled={pending} type="submit">
        {pending ? "Preparing…" : "Send message"}
      </Button>
      <p className="type-body-sm text-ink-muted">
        See our{" "}
        <Link
          className="focus-ring underline underline-offset-2 transition-colors hover:text-ink"
          href="/pages/privacy-policies"
        >
          Privacy Policy
        </Link>{" "}
        for how we use your details.
      </p>
    </form>
  );
}
