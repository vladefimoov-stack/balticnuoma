import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { bookingNumber, formatHandover, formatSelection } from "@/lib/booking/format";
import { normalizePhone } from "@/lib/booking/schema";
import { checkSelectionTiming, handoverDates, selectionDays } from "@/lib/booking/selection";

const days = (startDate: string, endDate: string) => ({ mode: "days" as const, startDate, endDate });

describe("formatSelection", () => {
  it("writes Lithuanian ranges with m. / d.", () => {
    assert.equal(formatSelection(days("2026-12-12", "2026-12-20"), "lt"), "2026 m. gruodžio 12–20 d.");
    assert.equal(formatSelection(days("2026-11-28", "2026-12-03"), "lt"), "2026 m. lapkričio 28 d. – gruodžio 3 d.");
    assert.equal(formatSelection(days("2026-12-05", "2026-12-05"), "lt"), "2026 m. gruodžio 5 d.");
  });
  it("crosses years", () => {
    assert.equal(
      formatSelection(days("2026-12-28", "2027-01-03"), "lt"),
      "2026 m. gruodžio 28 d. – 2027 m. sausio 3 d.",
    );
  });
  it("formats English ranges", () => {
    // ICU decides the spacing around the dash (it differs between Node versions).
    assert.match(formatSelection(days("2026-12-03", "2026-12-05"), "en"), /^3\s?–\s?5 December 2026$/);
  });
});

describe("rental days and handover", () => {
  it("counts the first and the last day (1 day = same day)", () => {
    assert.equal(selectionDays(days("2026-12-05", "2026-12-05")), 1);
    assert.equal(selectionDays(days("2026-12-28", "2027-01-03")), 7);
  });
  it("returns the car the day after the last day", () => {
    assert.deepEqual(handoverDates(days("2026-12-05", "2026-12-05")), { pickup: "2026-12-05", return: "2026-12-06" });
    assert.deepEqual(handoverDates(days("2026-12-30", "2026-12-31")), { pickup: "2026-12-30", return: "2027-01-01" });
  });
  it("writes the pickup / return moment", () => {
    assert.equal(formatHandover("2026-12-03", "10:00", "lt"), "gruodžio 3 d., 10:00");
    assert.equal(formatHandover("2026-12-03", "10:00", "en"), "3 December, 10:00");
  });
  it("rejects past and too distant dates", () => {
    const now = Date.parse("2026-12-09T10:00:00Z");
    assert.equal(checkSelectionTiming(days("2026-12-08", "2026-12-10"), now), "past");
    assert.equal(checkSelectionTiming(days("2026-12-09", "2026-12-09"), now), null);
    assert.equal(checkSelectionTiming(days("2026-12-10", "2028-01-10"), now), "too_far");
  });
});

describe("helpers", () => {
  it("pads booking numbers", () => assert.equal(bookingNumber(11), "EC-000011"));
  it("normalizes Lithuanian phone numbers", () => {
    assert.equal(normalizePhone("8 612 34567"), "+37061234567");
    assert.equal(normalizePhone("+370 (612) 34-567"), "+37061234567");
    assert.equal(normalizePhone("0049 151 1234567"), "+491511234567");
  });
});
