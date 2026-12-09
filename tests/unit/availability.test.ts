import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  dayBounds,
  dayRangeInterval,
  daysBetween,
  dayStatus,
  isIntervalFree,
  type Interval,
} from "@/lib/booking/availability";

const iso = (s: string) => new Date(s).getTime();

describe("dayStatus (Vilnius days)", () => {
  // A day rental 1–2 Dec: [1 Dec 00:00, 3 Dec 00:00) Vilnius = UTC+2 in winter.
  const dayRental: Interval = dayRangeInterval("2030-12-01", "2030-12-03");
  const busy = [dayRental];

  it("full-day bookings are busy", () => {
    assert.equal(dayStatus("2030-12-01", busy), "busy");
    assert.equal(dayStatus("2030-12-02", busy), "busy");
  });
  it("the return day is free again (half-open range)", () => assert.equal(dayStatus("2030-12-03", busy), "free"));
  it("any overlap makes the whole day busy (no half days)", () => {
    // A legacy period 5 Dec 10:00–14:00 Vilnius.
    const legacy: Interval = { start: iso("2030-12-05T08:00:00Z"), end: iso("2030-12-05T12:00:00Z") };
    assert.equal(dayStatus("2030-12-05", [legacy]), "busy");
    assert.equal(dayStatus("2030-12-06", [legacy]), "free");
  });
  it("uses Vilnius midnight, not UTC", () => assert.equal(dayRental.start, iso("2030-11-30T22:00:00Z")));
  it("handles the 23-hour DST day (29 Mar 2026)", () => {
    const day = dayBounds("2026-03-29");
    assert.equal((day.end - day.start) / 3_600_000, 23);
    assert.equal(dayStatus("2026-03-29", [dayRangeInterval("2026-03-29", "2026-03-30")]), "busy");
  });
});

describe("ranges", () => {
  it("counts nights across DST", () => assert.equal(daysBetween("2026-03-28", "2026-03-31"), 3));
  it("detects overlap with an existing booking", () => {
    const busy = [dayRangeInterval("2030-12-01", "2030-12-03")];
    assert.equal(isIntervalFree(dayRangeInterval("2030-12-02", "2030-12-04"), busy), false);
    assert.equal(isIntervalFree(dayRangeInterval("2030-12-03", "2030-12-05"), busy), true);
  });
});
