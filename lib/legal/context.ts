import "server-only";
import type { Locale } from "next-intl";
import { analyticsEnabled } from "@/lib/consent";
import { getPublicSettings } from "@/lib/data/settings";
import type { RentalRules } from "@/lib/db/json";

/** Date of the current wording of the legal pages (shown as "Atnaujinta …"). Bump when texts change. */
export const LEGAL_UPDATED = "2026-12-09";

/** Everything the legal texts interpolate. Empty requisites become visible placeholders. */
export type LegalContext = {
  locale: Locale;
  company: { name: string; code: string; vat: string | null; address: string };
  /** Office address (admin → Kontaktai); null when not set. */
  office: string | null;
  /** false (closed or no address) → handover at an agreed place in Klaipėda. */
  officeOpen: boolean;
  /** Pickup / return time, "10:00". */
  handoverTime: string;
  /** Default deposit, € (a car may set its own). */
  deposit: number;
  phone: string;
  phoneE164: string;
  email: string;
  privacyEmail: string;
  rules: RentalRules;
  analytics: boolean;
};

const PLACEHOLDER = {
  lt: { code: "[įmonės kodas]", address: "[buveinės adresas]", email: "[el. paštas]" },
  en: { code: "[company code]", address: "[registered address]", email: "[email]" },
} as const;

export async function getLegalContext(locale: Locale): Promise<LegalContext> {
  const { company, contacts, pricing, rentalRules } = await getPublicSettings();
  const ph = PLACEHOLDER[locale];
  const email = contacts.email ?? company.privacyEmail ?? ph.email;
  return {
    locale,
    company: {
      name: company.legalName,
      code: company.companyCode ?? ph.code,
      vat: company.vatCode,
      address: company.registeredAddress ?? ph.address,
    },
    office: contacts.officeAddress,
    officeOpen: contacts.officeOpen && Boolean(contacts.officeAddress),
    handoverTime: rentalRules.handover_time,
    deposit: pricing.deposit,
    phone: contacts.phone,
    phoneE164: contacts.phoneE164,
    email,
    privacyEmail: company.privacyEmail ?? email,
    rules: rentalRules,
    analytics: analyticsEnabled,
  };
}
