import { getTranslations } from "next-intl/server";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";

const STEPS = ["choose", "confirm", "handover"] as const;

export async function HowItWorks() {
  const t = await getTranslations("howItWorks");

  return (
    <section id="kaip-tai-veikia" className="lg:row-span-2 lg:grid lg:grid-rows-subgrid">
      <SectionHeading
        eyebrow={t("eyebrow")}
        title={t("title")}
        highlight={t("highlight").split(" ")}
        description={t("description")}
      />
      {/* Right column of the "advantages + steps" pair: the three steps go down a vertical line and
          stay in view (sticky) while the five advantages on the left scroll past. */}
      <ol className="relative mt-12 flex flex-col gap-10 rounded-card border border-line bg-surface p-6 md:p-8 lg:sticky lg:top-[calc(var(--nav-height)+2rem)] lg:self-start">
        <span
          aria-hidden
          className="absolute top-14 bottom-14 left-12 w-px bg-linear-to-b from-amber/50 via-amber/30 to-silver/0 md:left-14"
        />
        {STEPS.map((step, i) => (
          <Reveal as="li" key={step} delay={i} className="relative flex items-start gap-5">
            <span className="relative grid size-12 shrink-0 place-items-center rounded-full border border-amber/40 bg-surface font-display text-sm font-semibold text-amber-ink">
              {String(i + 1).padStart(2, "0")}
            </span>
            <div className="flex flex-col gap-1.5 pt-2.5">
              <h3 className="font-display text-xl font-semibold">{t(`steps.${step}.title`)}</h3>
              <p className="leading-relaxed text-muted">{t(`steps.${step}.text`)}</p>
            </div>
          </Reveal>
        ))}
      </ol>
    </section>
  );
}
