import { describe, expect, it } from "vitest";
import { rangesOverlap, slotIsAvailable } from "@/lib/availability";

describe("availability", () => {
  it("detects overlapping ranges", () => {
    const aStart = new Date("2026-08-28T10:00:00.000Z");
    const aEnd = new Date("2026-08-28T12:00:00.000Z");
    const bStart = new Date("2026-08-28T11:00:00.000Z");
    const bEnd = new Date("2026-08-28T13:00:00.000Z");
    expect(rangesOverlap(aStart, aEnd, bStart, bEnd)).toBe(true);
  });

  it("allows adjacent ranges", () => {
    const aStart = new Date("2026-08-28T10:00:00.000Z");
    const aEnd = new Date("2026-08-28T12:00:00.000Z");
    const bStart = new Date("2026-08-28T12:00:00.000Z");
    const bEnd = new Date("2026-08-28T14:00:00.000Z");
    expect(rangesOverlap(aStart, aEnd, bStart, bEnd)).toBe(false);
  });

  it("rejects a requested window that overlaps a holding booking", () => {
    const occupancy = [
      {
        startAt: new Date("2026-08-28T10:00:00.000Z"),
        endAt: new Date("2026-08-28T12:00:00.000Z"),
        status: "CONFIRMED" as const,
      },
    ];
    expect(
      slotIsAvailable(
        occupancy,
        new Date("2026-08-28T11:00:00.000Z"),
        new Date("2026-08-28T13:00:00.000Z"),
      ),
    ).toBe(false);
  });
});
