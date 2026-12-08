import { BadgeCheck, CalendarRange, Gauge, ShieldCheck, Zap, type LucideIcon } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Spotlight } from "@/components/ui/Spotlight";

const ITEMS: Array<{ key: "mileage" | "insurance" | "maintained" | "flexible" | "fast"; icon: LucideIcon }> = [
  { key: "mileage", icon: Gauge },
  { key: "insurance", icon: ShieldCheck },
  { key: "maintained", icon: BadgeCheck },
  { key: "flexible", icon: CalendarRange },
  { key: "fast", icon: Zap },
];

export async function Advantages() {
  const t = await getTranslations("advantages");

  return (
    <section id="privalumai" className="lg:row-span-2 lg:grid lg:grid-rows-subgrid">
      <SectionHeading
        eyebrow={t("eyebrow")}
        title={t("title")}
        highlight={t("highlight").split(" ")}
        description={t("description")}
      />
      {/* Left column of the "advantages + steps" pair: the five cards go down one by one. */}
      <ul className="mt-12 flex flex-col gap-3">
        {ITEMS.map(({ key, icon: Icon }, i) => (
          <Reveal as="li" key={key} delay={i}>
            <Spotlight className="rounded-card">
              <div className="flex items-start gap-5 rounded-card border border-line bg-surface p-5 md:p-6">
                <span className="grid size-12 shrink-0 place-items-center rounded-full border border-amber/30 bg-amber/8 text-amber-ink">
                  <Icon className="size-5" aria-hidden />
                </span>
                <div className="flex flex-col gap-1.5">
                  <h3 className="font-display text-lg font-semibold">{t(`items.${key}.title`)}</h3>
                  <p className="leading-relaxed text-muted">{t(`items.${key}.text`)}</p>
                </div>
              </div>
            </Spotlight>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
