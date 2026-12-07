"use client";

import { ChevronRight, Mail, MapPin, MessageCircle, X } from "lucide-react";

import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { shopConfig } from "@/lib/config";
import type { SupportWhatsApp } from "@/lib/contact";

import { NAV_CHIP_CLASS } from "./nav-chip";

const { contact } = shopConfig.site;

interface ContactDrawerProps {
  whatsapp?: SupportWhatsApp;
}

export function ContactDrawer({ whatsapp }: ContactDrawerProps) {
  const rows = [
    ...(whatsapp
      ? [
          {
            href: whatsapp.href,
            icon: MessageCircle,
            label: "WhatsApp",
          },
        ]
      : []),
    {
      href: `mailto:${contact.email}`,
      icon: Mail,
      label: "Email Us",
    },
    {
      href: contact.mapUrl,
      icon: MapPin,
      label: "Visit Us",
    },
  ];

  return (
    <Sheet>
      <SheetTrigger
        render={
          <button className={NAV_CHIP_CLASS} type="button">
            Help
          </button>
        }
      />
      <SheetContent
        className="w-(--drawer-search) max-w-full gap-0 border-l border-rule p-0"
        closeButton={false}
        side="right"
      >
        <SheetTitle className="sr-only">Contact us</SheetTitle>
        <div className="flex h-14 shrink-0 items-center justify-between px-(--gutter)">
          <span className="type-h3">Contact Us</span>
          <SheetClose
            aria-label="Close contact"
            className="focus-ring flex size-9 items-center justify-center"
            type="button"
          >
            <X className="size-4" strokeWidth={1.25} />
          </SheetClose>
        </div>
        <ul className="grid px-(--gutter)" role="list">
          {rows.map((row) => {
            const Icon = row.icon;
            return (
              <li key={row.label}>
                <a
                  className="type-label focus-ring flex min-h-9 items-center gap-3 border-b border-rule py-4 transition-opacity hover:opacity-80"
                  href={row.href}
                  rel="noreferrer"
                  target={row.href.startsWith("http") ? "_blank" : undefined}
                >
                  <Icon className="size-4 shrink-0" strokeWidth={1.25} />
                  <span className="flex-1">{row.label}</span>
                  <ChevronRight className="size-4" strokeWidth={1.25} />
                </a>
              </li>
            );
          })}
        </ul>
      </SheetContent>
    </Sheet>
  );
}
