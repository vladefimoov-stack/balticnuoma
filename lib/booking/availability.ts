import { addDaysIso, vilniusDayStart } from "@/lib/dates";

/**
 * Availability maths on busy intervals (epoch ms, half-open [start, end)).
 * Pure functions shared by the calendar (client) and the booking action (server).
 * Day boundaries are Vilnius midnights, so DST days (23 h / 25 h) are handled.
 * Rentals are whole days only: a day touched by any booking or block is busy.
 */

export type Interval = { start: number; end: number };
export type DayStatus = "free" | "busy";

export function dayBounds(isoDate: string): Interval {
  return { start: vilniusDayStart(isoDate).getTime(), end: vilniusDayStart(addDaysIso(isoDate, 1)).getTime() };
}

export function overlaps(a: Interval, b: Interval) {
  return a.start < b.end && b.start < a.end;
}

export function dayStatus(isoDate: string, busy: Interval[]): DayStatus {
  const day = dayBounds(isoDate);
  return busy.some((i) => overlaps(i, day)) ? "busy" : "free";
}

/** A day-rental period: from the first day's midnight to the midnight after the last day. */
export function dayRangeInterval(startDate: string, endDate: string): Interval {
  return { start: vilniusDayStart(startDate).getTime(), end: vilniusDayStart(endDate).getTime() };
}

export function isIntervalFree(interval: Interval, busy: Interval[]) {
  return !busy.some((b) => overlaps(b, interval));
}

/** Number of nights between two "YYYY-MM-DD" dates (calendar days, DST-safe). */
export function daysBetween(startDate: string, endDate: string) {
  const [y1, m1, d1] = startDate.split("-").map(Number);
  const [y2, m2, d2] = endDate.split("-").map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86_400_000);
}
