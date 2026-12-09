import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { DEFAULT_PRICING, DEFAULT_RENTAL_RULES } from "@/lib/data/defaults";
import { pricingSchema, rentalRulesSchema, resolvePricing, resolveRentalRules } from "@/lib/db/json";
import { isBookable, quoteDays, type QuoteResult } from "@/lib/pricing/calculate";
import { fromPricePerDay } from "@/lib/pricing/display";

const economy = { pricing: DEFAULT_PRICING, rules: DEFAULT_RENTAL_RULES };

// A category with a dearer car: daily + weekly only, no long-term tariff.
const noLongTerm = {
  pricing: resolvePricing(DEFAULT_PRICING, {
    daily: { enabled: true, price: 25 },
    weekly: { enabled: true, price: 150 },
    long_term: { enabled: false },
  }),
  rules: resolveRentalRules(DEFAULT_RENTAL_RULES, { allowed_rental_types: ["daily", "weekly"] }),
};

function total(result: QuoteResult) {
  assert.ok(result.ok, `expected a quote, got ${JSON.stringify(result)}`);
  return { total: result.quote.total, type: result.quote.rentalType, lines: result.quote.lines };
}

describe("quoteDays — defaults (18 €/day for 1–6 days, 115 €/week from 7, 105 €/week from 28)", () => {
  it("1–6 days are charged per day (18 € × n)", () => {
    for (let n = 1; n <= 6; n++) assert.equal(total(quoteDays(economy.pricing, economy.rules, n)).total, 18 * n);
  });
  it("6 days stay daily (108 € < 115 € week)", () => {
    const q = total(quoteDays(economy.pricing, economy.rules, 6));
    assert.equal(q.total, 108);
    assert.equal(q.type, "daily");
  });
  it("7 days = one week (115 €)", () => {
    const q = total(quoteDays(economy.pricing, economy.rules, 7));
    assert.equal(q.total, 115);
    assert.equal(q.type, "weekly");
  });
  it("9 days = 1 week + 2 days = 151 € (brief example)", () => {
    const q = total(quoteDays(economy.pricing, economy.rules, 9));
    assert.equal(q.total, 151);
    assert.deepEqual(
      q.lines.map((l) => [l.kind, l.quantity, l.total]),
      [
        ["weeks", 1, 115],
        ["days", 2, 36],
      ],
    );
  });
  it("27 days: weekly + 6 days (453 €), long-term not yet eligible", () => {
    const q = total(quoteDays(economy.pricing, economy.rules, 27));
    assert.equal(q.total, 453);
    assert.equal(q.type, "weekly");
  });
  it("28 days = 4 long-term weeks (420 €)", () => {
    const q = total(quoteDays(economy.pricing, economy.rules, 28));
    assert.equal(q.total, 420);
    assert.equal(q.type, "long_term");
  });
  it("30 days = 4 long-term weeks + 2 days pro rata (450 €)", () => {
    assert.equal(total(quoteDays(economy.pricing, economy.rules, 30)).total, 450);
  });
  it("rejects 0 days and more than a year", () => {
    assert.deepEqual(quoteDays(economy.pricing, economy.rules, 0), { ok: false, reason: "min_days", min: 1 });
    assert.equal(quoteDays(economy.pricing, economy.rules, 400).ok, false);
  });
  it("respects min_rental_days", () => {
    const rules = { ...economy.rules, min_rental_days: 3 };
    assert.deepEqual(quoteDays(economy.pricing, rules, 2), { ok: false, reason: "min_days", min: 3 });
    assert.equal(total(quoteDays(economy.pricing, rules, 3)).total, 54);
  });
  it("weekly-only car rounds leftover days up to a week", () => {
    const pricing = resolvePricing(DEFAULT_PRICING, { daily: { enabled: false } });
    const q = total(quoteDays(pricing, economy.rules, 9));
    assert.equal(q.total, 230);
    assert.equal(q.lines[1].kind, "extraWeek");
  });
});

describe("a category without the long-term tariff", () => {
  it("is bookable", () => assert.equal(isBookable(noLongTerm.pricing, noLongTerm.rules), true));
  it("10 days = 150 € + 3 × 25 € = 225 €", () =>
    assert.equal(total(quoteDays(noLongTerm.pricing, noLongTerm.rules, 10)).total, 225));
  it("35 days never uses the disabled long-term tariff", () => {
    assert.equal(total(quoteDays(noLongTerm.pricing, noLongTerm.rules, 35)).type, "weekly");
  });
});

describe("isBookable", () => {
  it("needs at least one enabled and allowed tariff", () => {
    const none = resolvePricing(DEFAULT_PRICING, {
      daily: { enabled: false },
      weekly: { enabled: false },
      long_term: { enabled: false },
    });
    assert.equal(isBookable(none, economy.rules), false);
    assert.equal(isBookable(economy.pricing, economy.rules), true);
  });
});

describe("defaults and legacy data", () => {
  it("deposit is 200 € and the handover time 10:00", () => {
    assert.equal(DEFAULT_PRICING.deposit, 200);
    assert.equal(DEFAULT_RENTAL_RULES.handover_time, "10:00");
  });
  it("an old hourly tariff in stored JSON is ignored", () => {
    const pricing = pricingSchema.parse({ ...DEFAULT_PRICING, hourly: { enabled: true, price: 6 } });
    assert.equal("hourly" in pricing, false);
  });
  it("an old hourly rental type is dropped; a list with nothing left means no restriction", () => {
    const rules = rentalRulesSchema.parse({ ...DEFAULT_RENTAL_RULES, allowed_rental_types: ["hourly", "daily"] });
    assert.deepEqual(rules.allowed_rental_types, ["daily"]);
    const onlyHourly = rentalRulesSchema.parse({ ...DEFAULT_RENTAL_RULES, allowed_rental_types: ["hourly"] });
    assert.equal(onlyHourly.allowed_rental_types, undefined);
  });
  it("rejects a malformed handover time", () => {
    assert.equal(rentalRulesSchema.safeParse({ ...DEFAULT_RENTAL_RULES, handover_time: "25:00" }).success, false);
  });
});

describe("rental rules inheritance", () => {
  it("an empty car override keeps the category's limits", async () => {
    const { rentalRulesOverrideSchema } = await import("@/lib/db/json");
    const category = rentalRulesOverrideSchema.parse({ mileage_limit_km_per_day: 250, min_rental_days: 2 });
    const car = rentalRulesOverrideSchema.parse({});
    assert.deepEqual(car, {});
    const rules = resolveRentalRules(DEFAULT_RENTAL_RULES, category, car);
    assert.equal(rules.mileage_limit_km_per_day, 250);
    assert.equal(rules.min_rental_days, 2);
  });
  it("a car can still lift a limit explicitly with null", async () => {
    const { rentalRulesOverrideSchema } = await import("@/lib/db/json");
    const rules = resolveRentalRules(
      DEFAULT_RENTAL_RULES,
      { mileage_limit_km_per_day: 250 },
      rentalRulesOverrideSchema.parse({ mileage_limit_km_per_day: null }),
    );
    assert.equal(rules.mileage_limit_km_per_day, null);
  });
});

describe("fromPricePerDay — the headline price", () => {
  it("uses the daily tariff (18 €)", () => assert.equal(fromPricePerDay(economy.pricing), 18));
  it("falls back to weekly / 7, then long-term / 7", () => {
    const noDaily = resolvePricing(DEFAULT_PRICING, { daily: { enabled: false } });
    assert.equal(fromPricePerDay(noDaily), 16);
    const longOnly = resolvePricing(DEFAULT_PRICING, { daily: { enabled: false }, weekly: { enabled: false } });
    assert.equal(fromPricePerDay(longOnly), 15);
  });
  it("is null when nothing is enabled", () => {
    const none = resolvePricing(DEFAULT_PRICING, {
      daily: { enabled: false },
      weekly: { enabled: false },
      long_term: { enabled: false },
    });
    assert.equal(fromPricePerDay(none), null);
  });
});
