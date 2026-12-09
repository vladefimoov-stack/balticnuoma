import { getTranslations } from "next-intl/server";
import { ContactList } from "@/components/contact/ContactList";
import { MapEmbed } from "@/components/contact/MapEmbed";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { site } from "@/lib/config/site";
import { officeOf, type Contacts, type OpeningHours } from "@/lib/data/defaults";
import { cn } from "@/lib/utils/cn";

type Props = { contacts: Contacts; hours: OpeningHours; locale: string; headingAs?: "h1" | "h2" };

export async function ContactSection({ contacts, hours, locale, headingAs = "h2" }: Props) {
  const t = await getTranslations("contactSection");
  const tc = await getTranslations("contact");
  // The map follows the office address from admin: open → a pin on the address; closed → the city only
  // with a "temporarily closed" badge; no address set → no map at all.
  const office = officeOf(contacts);
  const map =
    office.state === "open"
      ? { query: office.address, title: t("mapTitle"), zoom: 16 }
      : office.state === "closed"
        ? { query: site.city, title: t("mapCityTitle"), zoom: 12, badge: tc("officeClosed") }
        : null;

  return (
    <section
      id="kontaktai"
      className={cn(
        "container-site grid gap-12 py-24 md:py-32 lg:gap-16",
        map && "lg:grid-cols-2",
        // As the first block of the contacts page it also clears the fixed navbar.
        headingAs === "h1" && "pt-32 md:pt-40",
      )}
    >
      <div className="flex flex-col gap-10">
        <SectionHeading
          as={headingAs}
          eyebrow={t("eyebrow")}
          title={t("title")}
          highlight={t("highlight").split(" ")}
          description={t("description")}
        />
        <Reveal delay={1}>
          <ContactList contacts={contacts} hours={hours} locale={locale} />
        </Reveal>
      </div>
      {map && (
        <Reveal delay={2} className="min-h-[360px] lg:min-h-0">
          <MapEmbed {...map} locale={locale} className="h-full min-h-[360px]" />
        </Reveal>
      )}
    </section>
  );
}
