import { ArrowUpRight, Clock, Mail, MapPin, Phone, type LucideIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { TelegramIcon } from "@/components/ui/BrandIcons";
import { mapsDirectionsUrl } from "@/lib/config/site";
import { officeOf, type Contacts, type OpeningHours } from "@/lib/data/defaults";
import { formatOpeningHours } from "@/lib/format/hours";

type Props = { contacts: Contacts; hours: OpeningHours; locale: string };

type Item = {
  key: string;
  icon: LucideIcon | (() => ReactNode);
  label: string;
  value: ReactNode;
  href?: string;
  external?: boolean;
};

/**
 * Address (or "office temporarily closed"; nothing when no address is set), phone, Telegram, email and
 * opening hours as large rows.
 */
export async function ContactList({ contacts, hours, locale }: Props) {
  const t = await getTranslations("contactSection");
  const tc = await getTranslations("contact");
  const office = officeOf(contacts);

  const items: Item[] = [
    ...(office.state === "open"
      ? [
          {
            key: "address",
            icon: MapPin,
            label: t("address"),
            value: (
              <>
                {office.address}
                <span className="mt-1 flex items-center gap-1 text-sm text-amber-ink">
                  {tc("directions")}
                  <ArrowUpRight className="size-3.5" aria-hidden />
                </span>
              </>
            ),
            href: mapsDirectionsUrl(office.address),
            external: true,
          },
        ]
      : office.state === "closed"
        ? [{ key: "address", icon: MapPin, label: t("office"), value: t("officeClosed") }]
        : []),
    { key: "phone", icon: Phone, label: t("phone"), value: contacts.phone, href: `tel:${contacts.phoneE164}` },
    ...(contacts.telegramUrl
      ? [
          {
            key: "telegram",
            icon: () => <TelegramIcon size={20} />,
            label: "Telegram",
            value: t("telegramValue"),
            href: contacts.telegramUrl,
            external: true,
          },
        ]
      : []),
    ...(contacts.email
      ? [{ key: "email", icon: Mail, label: t("email"), value: contacts.email, href: `mailto:${contacts.email}` }]
      : []),
    {
      key: "hours",
      icon: Clock,
      label: t("hours"),
      value: formatOpeningHours(hours, locale).map((line) => (
        <span key={line} className="block">
          {line}
        </span>
      )),
    },
  ];

  return (
    <ul className="flex flex-col divide-y divide-line border-y border-line">
      {items.map(({ key, icon: Icon, label, value, href, external }) => {
        const content = (
          <>
            <span className="grid size-11 shrink-0 place-items-center rounded-full border border-line text-amber-ink">
              <Icon className="size-5" aria-hidden />
            </span>
            <span className="flex flex-col">
              <span className="text-xs tracking-[0.14em] text-muted uppercase">{label}</span>
              <span className="mt-1 text-lg font-medium">{value}</span>
            </span>
          </>
        );
        return (
          <li key={key}>
            {href ? (
              <a
                href={href}
                {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="flex items-center gap-5 py-5 transition-colors hover:text-amber-soft"
              >
                {content}
              </a>
            ) : (
              <div className="flex items-center gap-5 py-5">{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
