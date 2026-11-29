import type { Pricing } from "@/lib/db/json";
import { addDaysIso } from "@/lib/dates";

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

const DAY_MS = 86_400_000;

/**
 * Last day of a website rental that starts on `start` and should reach `picked` (both ISO dates, inclusive),
 * rounded UP to whole weeks — at least one: 29.12 → 10.01 (13 days) becomes 29.12 → 11.01 (2 weeks).
 */
export function wholeWeeksEnd(start: string, picked: string): string {
  const days = Math.round((Date.parse(`${picked}T12:00:00Z`) - Date.parse(`${start}T12:00:00Z`)) / DAY_MS) + 1;
  const weeks = Math.max(1, Math.ceil(days / 7));
  return addDaysIso(start, weeks * 7 - 1);
}
