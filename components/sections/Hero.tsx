import { ArrowRight, Phone } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { ButtonAnchor, ButtonLink } from "@/components/ui/Button";

/**
 * Home hero with a lightweight SVG backdrop (accent light trails).
 * The H1 is plain server HTML (no reveal animation) — it is the LCP element.
 * `priceFrom` = cheapest daily price (hidden when nothing is priced); `phone` = E.164 for the call button.
 * The `highlight` words of the title get the accent gradient.
 */
export async function Hero({ priceFrom, phone }: { priceFrom: number | null; phone: string }) {
  const t = await getTranslations("home");
  const title = t("title");
  const highlight = t("highlight");
  const at = highlight ? title.indexOf(highlight) : -1;

  return (
    <section className="relative isolate flex min-h-[100svh] items-end overflow-hidden pb-24 bg-aurora md:items-center md:pb-0">
      <HeroBackdrop />
      <div className="container-site pt-(--nav-height)">
        <p className="eyebrow">{t("eyebrow")}</p>
        <h1 className="mt-5 max-w-5xl text-display-xl font-extrabold">
          {at < 0 ? (
            title
          ) : (
            <>
              {title.slice(0, at)}
              <span className="text-gradient">{highlight}</span>
              {title.slice(at + highlight.length)}
            </>
          )}
        </h1>
        <p className="mt-7 max-w-xl text-lg leading-relaxed text-muted">{t("subtitle")}</p>
        {priceFrom !== null && (
          <p className="mt-6 inline-flex rounded-pill border border-amber/30 bg-amber/8 px-4 py-2 font-display text-lg font-extrabold text-amber-ink">
            {t("priceFrom", { price: priceFrom })}
          </p>
        )}
        <div className="mt-10 flex flex-wrap items-center gap-4">
          <ButtonLink href="/automobiliai" size="lg">
            {t("cta")}
            <ArrowRight className="size-4" aria-hidden />
          </ButtonLink>
          <ButtonAnchor href={`tel:${phone}`} size="lg" variant="secondary">
            <Phone className="size-4" aria-hidden />
            {t("ctaSecondary")}
          </ButtonAnchor>
        </div>
      </div>
    </section>
  );
}

/** Lightweight CSS/SVG backdrop: accent light-trails on a perspective floor. */
function HeroBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      <svg
        className="absolute inset-x-0 bottom-0 h-[55%] w-full opacity-40"
        viewBox="0 0 1440 500"
        preserveAspectRatio="none"
        fill="none"
      >
        <defs>
          <linearGradient id="trail" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" style={{ stopColor: "var(--color-amber)" }} stopOpacity="0" />
            <stop offset=".5" style={{ stopColor: "var(--color-amber)" }} stopOpacity=".9" />
            <stop offset="1" style={{ stopColor: "var(--color-silver)" }} stopOpacity="0" />
          </linearGradient>
          <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={{ stopColor: "var(--color-bg)" }} stopOpacity="1" />
            <stop offset=".35" style={{ stopColor: "var(--color-bg)" }} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <path
            key={i}
            d={`M-80 ${500 - i * 18} C 420 ${430 - i * 40}, 980 ${300 - i * 30}, 1520 ${140 + i * 22}`}
            stroke="url(#trail)"
            strokeWidth={i === 2 ? 1.6 : 0.8}
            strokeOpacity={1 - i * 0.12}
          />
        ))}
        <rect width="1440" height="500" fill="url(#fade)" />
      </svg>
      <div className="absolute inset-x-0 bottom-0 h-40 bg-linear-to-t from-bg to-transparent" />
    </div>
  );
}
