import type { BookingStatus } from "@/lib/constants";
import { HOLDING_STATUSES } from "@/lib/constants";

export type OccupancyWindow = {
  startAt: Date;
  endAt: Date;
  status: BookingStatus;
};

/**
 * Standard half-open overlap: existingStart < requestedEnd AND existingEnd > requestedStart
 */
export function rangesOverlap(
  existingStart: Date,
  existingEnd: Date,
  requestedStart: Date,
  requestedEnd: Date,
): boolean {
  return existingStart < requestedEnd && existingEnd > requestedStart;
}

export function isHoldingStatus(status: BookingStatus): boolean {
  return HOLDING_STATUSES.includes(status);
}

export function slotIsAvailable(
  occupancy: OccupancyWindow[],
  requestedStart: Date,
  requestedEnd: Date,
  now = new Date(),
): boolean {
  return !occupancy.some((window) => {
    if (!isHoldingStatus(window.status)) return false;
    if (window.status === "PENDING_PAYMENT" && window.endAt <= now) {
      return false;
    }
    return rangesOverlap(window.startAt, window.endAt, requestedStart, requestedEnd);
  });
}

export function assertValidBookingWindow(
  startAt: Date,
  endAt: Date,
  opts: {
    now?: Date;
    minMinutes: number;
    maxMinutes: number;
  },
): void {
  const now = opts.now ?? new Date();
  if (!(startAt instanceof Date) || Number.isNaN(startAt.getTime())) {
    throw new Error("INVALID_START");
  }
  if (!(endAt instanceof Date) || Number.isNaN(endAt.getTime())) {
    throw new Error("INVALID_END");
  }
  if (endAt <= startAt) {
    throw new Error("END_BEFORE_START");
  }
  if (startAt.getTime() < now.getTime() - 60_000) {
    throw new Error("START_IN_PAST");
  }
  const minutes = (endAt.getTime() - startAt.getTime()) / 60_000;
  if (minutes < opts.minMinutes) {
    throw new Error("DURATION_TOO_SHORT");
  }
  if (minutes > opts.maxMinutes) {
    throw new Error("DURATION_TOO_LONG");
  }
}
