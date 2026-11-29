import type { Pricing } from "@/lib/db/json";

/**
 * What the public site offers. The site is for Bolt drivers, who rent by whole weeks and months
 * (owner, 2026-11-29): the hourly and daily tariffs are switched off for website visitors even when
 * they are enabled in admin. Staff can still book any period by hand (/admin/rezervacijos/nauja).
 */
export function publicPricing(pricing: Pricing): Pricing {
  return {
    ...pricing,
    hourly: { ...pricing.hourly, enabled: false },
    daily: { ...pricing.daily, enabled: false },
  };
}

/** Rental lengths offered in the booking widget, in weeks (4 weeks ≈ a month). */
export const WEEK_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 16, 20, 26] as const;
