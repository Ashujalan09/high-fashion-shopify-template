import { Mail, MapPin, MessageCircle } from "lucide-react";
import type { Metadata } from "next";

import { ContactForm } from "@/components/content/contact-form";
import { ContentPage, ContentSection } from "@/components/content/content-page";
import { Link } from "@/components/ui/link";
import { shopConfig } from "@/lib/config";
import { getSupportWhatsApp } from "@/lib/contact/server";
import { buildAlternates, buildOpenGraph } from "@/lib/seo";

const { contact } = shopConfig.site;

export const metadata: Metadata = {
  alternates: buildAlternates({ pathname: "/pages/contact-us" }),
  description: `Contact ${shopConfig.site.name} about orders, sizing, returns and appointments by WhatsApp, email or at the studio.`,
  openGraph: buildOpenGraph({
    description: `Contact ${shopConfig.site.name} about orders, sizing, returns and appointments by WhatsApp, email or at the studio.`,
    title: "Contact Us",
    type: "website",
    url: "/pages/contact-us",
  }),
  title: "Contact Us",
};

export default async function ContactPage() {
  const whatsapp = await getSupportWhatsApp();

  const channels = [
    ...(whatsapp
      ? [
          {
            href: whatsapp.href,
            icon: MessageCircle,
            label: "WhatsApp",
            lines: [whatsapp.number, contact.hours],
          },
        ]
      : []),
    {
      href: `mailto:${contact.email}`,
      icon: Mail,
      label: "Email",
      lines: [contact.email, "We reply within one working day."],
    },
    {
      href: contact.mapUrl,
      icon: MapPin,
      label: "Visit us",
      lines: [contact.address, contact.hours],
    },
  ];

  return (
    <ContentPage title="Need help?">
      <ContentSection>
        <p>
          Our team is here for product and sizing questions, orders, returns and anything else.
          Reach us {whatsapp ? "on WhatsApp or " : ""}by e-mail — or send a message below.
        </p>
      </ContentSection>

      <ContentSection>
        <p>
          For order tracking, shipping, returns and policy help, visit the{" "}
          <Link className="focus-ring text-ink underline underline-offset-4" href="/support">
            Support Centre
          </Link>
          .
        </p>
      </ContentSection>

      <div className="grid gap-8 tablet:grid-cols-2 desktop:grid-cols-3">
        {channels.map((channel) => {
          const Icon = channel.icon;
          return (
            <a
              className="focus-ring grid min-h-9 content-start gap-3 border-t border-rule pt-4 transition-opacity hover:opacity-80"
              href={channel.href}
              key={channel.label}
              rel={channel.href.startsWith("http") ? "noreferrer" : undefined}
              target={channel.href.startsWith("http") ? "_blank" : undefined}
            >
              <span className="type-label flex items-center gap-2">
                <Icon className="size-4" strokeWidth={1.25} />
                {channel.label}
              </span>
              {channel.lines.map((line) => (
                <span className="type-body text-ink-muted" key={line}>
                  {line}
                </span>
              ))}
            </a>
          );
        })}
      </div>

      <ContentSection heading="Send us a message">
        <ContactForm />
      </ContentSection>
    </ContentPage>
  );
}
