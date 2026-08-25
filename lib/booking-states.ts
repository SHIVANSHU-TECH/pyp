import type { BookingStatus } from "@/lib/constants";

const TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  DRAFT: ["PENDING_PAYMENT", "CANCELLED"],
  PENDING_PAYMENT: ["PAID", "CONFIRMED", "ACTIVE", "PAYMENT_FAILED", "EXPIRED", "CANCELLED"],
  PAID: ["CONFIRMED", "ACTIVE", "CANCELLED", "COMPLETED"],
  CONFIRMED: ["ACTIVE", "COMPLETED", "CANCELLED"],
  ACTIVE: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
  EXPIRED: [],
  PAYMENT_FAILED: ["PENDING_PAYMENT", "CANCELLED"],
};

export function canTransition(from: BookingStatus, to: BookingStatus): boolean {
  if (from === to) return true;
  return TRANSITIONS[from].includes(to);
}

export function bookingStatusLabel(status: BookingStatus): string {
  switch (status) {
    case "DRAFT":
      return "Draft";
    case "PENDING_PAYMENT":
      return "Awaiting payment";
    case "PAID":
      return "Paid";
    case "CONFIRMED":
      return "Scheduled";
    case "ACTIVE":
      return "Live";
    case "COMPLETED":
      return "Completed";
    case "CANCELLED":
      return "Cancelled";
    case "EXPIRED":
      return "Expired";
    case "PAYMENT_FAILED":
      return "Payment failed";
  }
}

export function isPubliclyLive(args: {
  bookingStatus: BookingStatus;
  startAt: Date;
  endAt: Date;
  moderationStatus: string;
  now?: Date;
}): boolean {
  const now = args.now ?? new Date();
  const paid = ["PAID", "CONFIRMED", "ACTIVE"].includes(args.bookingStatus);
  return (
    paid &&
    args.moderationStatus === "approved" &&
    args.startAt <= now &&
    args.endAt > now
  );
}
