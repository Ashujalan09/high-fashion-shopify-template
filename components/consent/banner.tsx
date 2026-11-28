"use client";

import { cn } from "cn";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";
import { Link } from "@/components/ui/link";
import { CONSENT_EVENT, type ConsentChoice, readConsent, writeConsent } from "@/lib/consent";

const subscribeNever = () => () => {};

function subscribeConsent(onChange: () => void) {
  window.addEventListener(CONSENT_EVENT, onChange);
  return () => window.removeEventListener(CONSENT_EVENT, onChange);
}

export function ConsentBanner() {
  const pathname = usePathname();
  // The consent cookie is client-only: render nothing on the server and during hydration, then read it.
  const hydrated = useSyncExternalStore(
    subscribeNever,
    () => true,
    () => false,
  );
  const consent = useSyncExternalStore(subscribeConsent, readConsent, () => null);

  if (!hydrated || consent !== null) return null;

  function choose(choice: ConsentChoice) {
    writeConsent(choice);
  }

  return (
    <section
      aria-describedby="consent-description"
      aria-labelledby="consent-title"
      aria-live="polite"
      className={cn(
        "fixed inset-x-0 bottom-0 z-(--z-header) animate-in border-t border-rule bg-paper px-6 pt-10 pb-10 slide-in-from-bottom duration-(--motion-base) ease-(--ease-standard) motion-reduce:animate-none desktop:px-10 desktop:pt-10 desktop:pb-20",
        pathname === "/cart" && "max-desktop:hidden",
      )}
      data-slot="consent-banner"
    >
      <div className="flex flex-col gap-10 desktop:flex-row desktop:items-center desktop:gap-8">
        <div className="grid flex-1 gap-4">
          <h2 className="type-h3" id="consent-title">
            We value your privacy
          </h2>
          <p className="type-body-sm text-ink-muted" id="consent-description">
            We use essential cookies to make our site work. With your consent, we&apos;d also like
            to use analytics and marketing cookies to improve your shopping experience. See our{" "}
            <Link
              className="focus-ring underline underline-offset-2 transition-colors hover:text-ink"
              href="/pages/privacy-policies"
            >
              Privacy Policy
            </Link>{" "}
            for how we use cookies.
          </p>
        </div>
        <div className="flex flex-col gap-4 desktop:flex-row desktop:shrink-0">
          <Button
            className="w-full desktop:w-auto"
            onClick={() => choose("essential")}
            type="button"
            variant="outline"
          >
            Only Essentials
          </Button>
          <Button className="w-full desktop:w-auto" onClick={() => choose("all")} type="button">
            Allow All
          </Button>
        </div>
      </div>
    </section>
  );
}
