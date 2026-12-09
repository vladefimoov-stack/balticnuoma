import { daysBetween } from "@/lib/booking/availability";
import { formatSelection } from "@/lib/booking/format";
import { TIME_ZONE, vilniusToday } from "@/lib/dates";
import type { Range } from "@/lib/db/range";

/* Lithuanian formatting for the admin panel (always Europe/Vilnius). */

const dateTime = new Intl.DateTimeFormat("lt-LT", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

const shortDate = new Intl.DateTimeFormat("lt-LT", { timeZone: TIME_ZONE, month: "short", day: "numeric" });

export function formatDateTime(value: string | Date | null | undefined) {
  if (!value) return "—";
  return dateTime.format(new Date(value));
}

export function formatShortDate(isoDate: string) {
  return shortDate.format(new Date(`${isoDate}T12:00:00Z`));
}

/** Vilnius calendar date ("YYYY-MM-DD") of an instant. */
export function vilniusDate(value: Date | number) {
  return vilniusToday(new Date(value));
}

/**
 * First and last day (inclusive) of a booking period. Rentals are whole Vilnius days; an old period
 * that doesn't end at midnight (a former hourly booking) counts the day it ends on.
 */
export function dayBoundsOf(range: Range) {
  const first = vilniusDate(range.start);
  const last = vilniusDate(range.end.getTime() - 1);
  return { first, last, days: daysBetween(first, last) + 1 };
}

/** "2026 m. gruodžio 3–4 d." */
export function formatRange(range: Range) {
  const { first, last } = dayBoundsOf(range);
  return formatSelection({ mode: "days", startDate: first, endDate: last }, "lt");
}

/** "1 para" / "3 paros" / "10 parų". */
export function formatDuration(range: Range) {
  const { days } = dayBoundsOf(range);
  const mod10 = days % 10;
  const mod100 = days % 100;
  const word =
    mod10 === 1 && mod100 !== 11 ? "para" : mod10 >= 2 && mod10 <= 9 && (mod100 < 12 || mod100 > 19) ? "paros" : "parų";
  return `${days} ${word}`;
}

export const RENTAL_TYPE_LABEL = {
  daily: "Paros",
  weekly: "Savaitės",
  long_term: "Ilgalaikė",
} as const;

/** Tariff label; an old "hourly" row (before migration 20261209100000) still gets a readable name. */
export function rentalTypeLabel(type: string) {
  return (RENTAL_TYPE_LABEL as Record<string, string>)[type] ?? "Valandinė (sena)";
}

export function formatMoney(value: number | string | null | undefined) {
  if (value === null || value === undefined) return "—";
  const n = typeof value === "string" ? Number(value) : value;
  return new Intl.NumberFormat("lt-LT", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(n);
}
