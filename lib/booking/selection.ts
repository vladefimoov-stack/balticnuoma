import { addDaysIso, vilniusToday } from "@/lib/dates";
import type { Pricing, RentalRules } from "@/lib/db/json";
import { quoteDays, type QuoteResult } from "@/lib/pricing/calculate";
import { dayRangeInterval, daysBetween, type Interval } from "./availability";
import type { Selection } from "./schema";

/** How far ahead a booking may start / end. */
export const BOOKING_HORIZON_DAYS = 365;

/**
 * The occupied period: whole Vilnius days, first..last day inclusive. The car is handed over on the
 * first day at the handover time and returned the day after the last one at the same time (a day = 24 h),
 * so back-to-back rentals share that morning.
 */
export function selectionInterval(selection: Selection): Interval {
  return dayRangeInterval(selection.startDate, addDaysIso(selection.endDate, 1));
}

export function selectionDays(selection: Selection) {
  return daysBetween(selection.startDate, selection.endDate) + 1;
}

/** Pickup and return dates: the first day, and the day after the last one. */
export function handoverDates(selection: Selection) {
  return { pickup: selection.startDate, return: addDaysIso(selection.endDate, 1) };
}

export function quoteSelection(pricing: Pricing, rules: RentalRules, selection: Selection): QuoteResult {
  return quoteDays(pricing, rules, selectionDays(selection));
}

/** Calendar sanity: not in the past, not beyond the horizon. */
export function checkSelectionTiming(selection: Selection, now = Date.now()): "past" | "too_far" | null {
  const today = vilniusToday(new Date(now));
  const horizon = addDaysIso(today, BOOKING_HORIZON_DAYS);
  if (selection.endDate < selection.startDate) return "past";
  if (selection.startDate < today) return "past";
  if (selection.endDate > horizon) return "too_far";
  return null;
}
