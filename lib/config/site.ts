/**
 * Static business facts used across the site (navbar, footer, JSON-LD, contacts).
 * Values that the owner edits at runtime (prices, hours, office address, notify email) live
 * in the Supabase `settings` table — these are the compile-time fallbacks. The office address
 * is never hard-coded: it comes from admin → Nustatymai → Kontaktai (empty = no address, no map).
 */
export const site = {
  /** Marketing name (owner, 2026-12-08). The legal entity is MB Baltra (settings.company). */
  name: "econuom",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").trim().replace(/\/+$/, ""),
  phone: {
    display: "+370 624 82 315",
    e164: "+37062482315",
  },
  /** Telegram username without `@`. Empty → the Telegram button is hidden. */
  telegramUsername: (process.env.NEXT_PUBLIC_TELEGRAM_USERNAME ?? "").replace(/^@/, ""),
  /** The city we work in (the office address itself is a setting). */
  city: "Klaipėda",
  country: "LT",
  countryName: "Lietuva",
  /** Fallback opening hours (I–V 9:00–18:00). Editable later in admin settings. */
  openingHours: [{ days: ["Mo", "Tu", "We", "Th", "Fr"], opens: "09:00", closes: "18:00" }],
  timeZone: "Europe/Vilnius",
} as const;

export const telegramUrl = site.telegramUsername ? `https://t.me/${site.telegramUsername}` : null;

/** Google Maps directions to an address typed in admin ("Birutės g. 14, Klaipėda"). */
export function mapsDirectionsUrl(address: string) {
  const query = address.includes(site.city) ? address : `${address}, ${site.city}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${query}, ${site.countryName}`)}`;
}
