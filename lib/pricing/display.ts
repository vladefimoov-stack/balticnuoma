import type { Pricing } from "@/lib/db/json";

/**
 * Display helpers for tariffs (the booking price calculation lives in lib/pricing/calculate.ts).
 */

/** Headline daily price ("nuo … € / parą"): the daily tariff, else weekly / 7, else long-term / 7. */
export function fromPricePerDay(pricing: Pricing): number | null {
  if (pricing.daily.enabled) return pricing.daily.price;
  if (pricing.weekly.enabled) return Math.round(pricing.weekly.price / 7);
  if (pricing.long_term.enabled) return Math.round(pricing.long_term.price_per_week / 7);
  return null;
}
