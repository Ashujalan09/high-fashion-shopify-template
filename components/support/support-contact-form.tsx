"use client";

import { ChevronDownIcon } from "lucide-react";
import { useActionState, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link } from "@/components/ui/link";
import { Textarea } from "@/components/ui/textarea";
import { shopConfig } from "@/lib/config";
import { submitContactMessageAction } from "@/lib/contact/action";
import type { ContactMessageResult } from "@/lib/contact/types";

const TOPICS = [
  "Orders & delivery",
  "Returns & alterations",
  "Sizing & fit",
  "Product care",
  "Something else",
];

const FIELD_CLASS = "h-11 border-ink";
const INITIAL_STATE: ContactMessageResult | null = null;

interface SupportValues {
  email: string;
  message: string;
  name: string;
  orderReference: string;
  topic: string;
}

const INITIAL_VALUES: SupportValues = {
  email: "",
  message: "",
  name: "",
  orderReference: "",
  topic: "",
};

export function SupportContactForm() {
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

  function update(field: keyof SupportValues, value: string) {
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
      <input name="source" type="hidden" value="support" />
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
      <div className="grid gap-2">
        <Label className="type-label" htmlFor="support-name">
          Your name <span aria-hidden="true">*</span>
        </Label>
        <Input
          aria-describedby={fieldErrors.name ? "support-name-error" : undefined}
          aria-invalid={Boolean(fieldErrors.name)}
          autoComplete="name"
          className={FIELD_CLASS}
          id="support-name"
          maxLength={120}
          name="name"
          onChange={(event) => update("name", event.target.value)}
          placeholder="Your full name"
          ref={nameRef}
          required
          value={values.name}
        />
        {fieldErrors.name ? (
          <p className="type-body-sm text-error-rule" id="support-name-error" role="alert">
            {fieldErrors.name}
          </p>
        ) : null}
      </div>
      <div className="grid gap-2">
        <Label className="type-label" htmlFor="support-email">
          Email address <span aria-hidden="true">*</span>
        </Label>
        <Input
          aria-describedby={fieldErrors.email ? "support-email-error" : undefined}
          aria-invalid={Boolean(fieldErrors.email)}
          autoComplete="email"
          className={FIELD_CLASS}
          id="support-email"
          maxLength={254}
          name="email"
          onChange={(event) => update("email", event.target.value)}
          placeholder="you@example.com"
          required
          type="email"
          value={values.email}
        />
        {fieldErrors.email ? (
          <p className="type-body-sm text-error-rule" id="support-email-error" role="alert">
            {fieldErrors.email}
          </p>
        ) : null}
      </div>
      <div className="grid gap-2">
        <Label className="type-label" htmlFor="support-topic">
          Topic <span aria-hidden="true">*</span>
        </Label>
        <div className="relative">
          <select
            className="type-body focus-ring h-11 w-full cursor-pointer appearance-none rounded-control border border-ink bg-transparent px-3 pr-10 text-ink transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            id="support-topic"
            name="topic"
            onChange={(event) => update("topic", event.target.value)}
            required
            value={values.topic}
          >
            <option disabled value="">
              Choose a topic
            </option>
            {TOPICS.map((topic) => (
              <option key={topic} value={topic}>
                {topic}
              </option>
            ))}
          </select>
          <ChevronDownIcon
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-ink-muted"
            strokeWidth={1.25}
          />
        </div>
      </div>
      <div className="grid gap-2">
        <Label className="type-label" htmlFor="support-order">
          Order reference (optional)
        </Label>
        <Input
          autoComplete="off"
          className={FIELD_CLASS}
          id="support-order"
          maxLength={64}
          name="orderReference"
          onChange={(event) => update("orderReference", event.target.value)}
          placeholder="Enter order reference"
          value={values.orderReference}
        />
      </div>
      <div className="grid gap-2">
        <Label className="type-label" htmlFor="support-message">
          Message <span aria-hidden="true">*</span>
        </Label>
        <Textarea
          aria-describedby={fieldErrors.message ? "support-message-error" : undefined}
          aria-invalid={Boolean(fieldErrors.message)}
          className="type-body min-h-28 border-ink"
          id="support-message"
          maxLength={4000}
          name="message"
          onChange={(event) => update("message", event.target.value)}
          placeholder="How can I help?"
          required
          value={values.message}
        />
        {fieldErrors.message ? (
          <p className="type-body-sm text-error-rule" id="support-message-error" role="alert">
            {fieldErrors.message}
          </p>
        ) : null}
      </div>
      <p className="type-body-sm text-ink-muted">
        Please don’t include sensitive payment or sign-in information.
      </p>
      <Button disabled={pending} size="lg" type="submit">
        {pending ? "Preparing…" : "Send Message"}
      </Button>
      <p className="type-body-sm text-ink-muted">
        By sending this message, you agree to the{" "}
        <Link
          className="focus-ring text-ink underline decoration-ink underline-offset-4"
          href="/pages/privacy-policies"
        >
          Privacy Policy
        </Link>
        .
      </p>
    </form>
  );
}
