const MIN_DIGITS = 10;

export interface SupportWhatsApp {
  href: string;
  number: string;
}

export function toSupportWhatsApp(value: string | null | undefined): SupportWhatsApp | undefined {
  const number = value?.trim();
  if (!number) return undefined;

  const digits = number.replace(/\D/g, "");
  if (digits.length < MIN_DIGITS) return undefined;

  return { href: `https://wa.me/${digits}`, number };
}
