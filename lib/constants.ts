export const PRODUCT_NAME = "Promote Yourself";
export const PRODUCT_TAGLINE = "Your space. Your time. Your promotion.";
export const PRODUCT_SUBHEADLINE =
  "Book a premium promotional spot and put your brand, product, content, or idea in front of real visitors.";

export const DEFAULT_TIMEZONE = "Asia/Kolkata";

export const SLOT_COUNT = 3;

export const CATEGORIES = [
  "Personal",
  "Business",
  "Startup",
  "Product",
  "Service",
  "Creator",
  "Content",
  "Event",
  "Community",
  "Other",
] as const;

export type PromotionCategory = (typeof CATEGORIES)[number];

export const BOOKING_STATUSES = [
  "DRAFT",
  "PENDING_PAYMENT",
  "PAID",
  "CONFIRMED",
  "ACTIVE",
  "COMPLETED",
  "CANCELLED",
  "EXPIRED",
  "PAYMENT_FAILED",
] as const;

export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const HOLDING_STATUSES: BookingStatus[] = [
  "PENDING_PAYMENT",
  "PAID",
  "CONFIRMED",
  "ACTIVE",
];

export const MODERATION_STATUSES = [
  "pending",
  "approved",
  "rejected",
  "paused",
  "removed",
] as const;

export type ModerationStatus = (typeof MODERATION_STATUSES)[number];

export const REPORT_REASONS = [
  { value: "illegal", label: "Illegal products or services" },
  { value: "malware", label: "Malware or harmful software" },
  { value: "phishing", label: "Phishing or credential theft" },
  { value: "fraud", label: "Fraud or scam" },
  { value: "hate", label: "Hate or harassment" },
  { value: "sexual", label: "Explicit sexual content" },
  { value: "dangerous", label: "Dangerous or violent activity" },
  { value: "spam", label: "Spam or misleading" },
  { value: "other", label: "Other" },
] as const;

export const DEFAULT_PRICING = {
  hourlyRatePaise: 900,
  dailyRatePaise: 9900,
  threeDayRatePaise: 24900,
  sevenDayRatePaise: 49900,
  minBookingMinutes: 60,
  maxBookingMinutes: 7 * 24 * 60,
  taxBps: 0,
  currency: "INR",
  paymentHoldMinutes: 15,
  presenceTtlSeconds: 45,
} as const;

export const TIME_STEP_MINUTES = 30;

export const PROHIBITED_CONTENT_SUMMARY = [
  "Illegal products or services",
  "Malware, phishing, or fraud",
  "Hate content",
  "Explicit sexual content",
  "Dangerous illegal services",
];
