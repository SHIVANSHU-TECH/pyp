import { describe, expect, it } from "vitest";
import { calculatePricePaise, priceBreakdown } from "@/lib/pricing";

describe("pricing", () => {
  it("charges hourly for short windows", () => {
    const start = new Date("2026-08-28T04:30:00.000Z");
    const end = new Date("2026-08-28T08:30:00.000Z");
    expect(calculatePricePaise(start, end)).toBe(3600);
  });

  it("uses the daily package for 24 hours", () => {
    const start = new Date("2026-08-28T04:30:00.000Z");
    const end = new Date("2026-08-29T04:30:00.000Z");
    expect(calculatePricePaise(start, end)).toBe(9900);
  });

  it("uses the 3-day package for 72 hours", () => {
    const start = new Date("2026-08-28T04:30:00.000Z");
    const end = new Date("2026-08-31T04:30:00.000Z");
    expect(calculatePricePaise(start, end)).toBe(24900);
  });

  it("uses the 7-day package for a week", () => {
    const start = new Date("2026-08-28T04:30:00.000Z");
    const end = new Date("2026-09-04T04:30:00.000Z");
    expect(calculatePricePaise(start, end)).toBe(49900);
  });

  it("adds tax in the breakdown", () => {
    const start = new Date("2026-08-28T04:30:00.000Z");
    const end = new Date("2026-08-28T05:30:00.000Z");
    const result = priceBreakdown(start, end, {
      hourlyRatePaise: 900,
      dailyRatePaise: 9900,
      threeDayRatePaise: 24900,
      sevenDayRatePaise: 49900,
      taxBps: 1800,
    });
    expect(result.amountPaise).toBe(900);
    expect(result.taxPaise).toBe(162);
    expect(result.totalPaise).toBe(1062);
  });
});
