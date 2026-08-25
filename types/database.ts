import type { BookingStatus, ModerationStatus, PromotionCategory } from "@/lib/constants";

export type Json = Record<string, unknown>;

export type Profile = {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  role: "user" | "admin";
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
};

export type Slot = {
  id: number;
  name: string;
  slug: string;
  is_active: boolean;
  sort_order: number;
};

export type PlatformSettings = {
  id: number;
  slot_count: number;
  currency: string;
  timezone: string;
  min_booking_minutes: number;
  max_booking_minutes: number;
  tax_bps: number;
  hourly_rate_paise: number;
  daily_rate_paise: number;
  three_day_rate_paise: number;
  seven_day_rate_paise: number;
  payment_hold_minutes: number;
  presence_ttl_seconds: number;
  moderation_required: boolean;
};

export type Booking = {
  id: string;
  user_id: string;
  slot_id: number;
  status: BookingStatus;
  start_at: string;
  end_at: string;
  timezone: string;
  duration_minutes: number;
  amount_paise: number;
  tax_paise: number;
  total_paise: number;
  currency: string;
  razorpay_order_id: string | null;
  payment_expires_at: string | null;
  contact_name: string;
  contact_email: string;
  contact_phone: string | null;
  terms_accepted_at: string;
  cancelled_at: string | null;
  cancel_reason: string | null;
  created_at: string;
  updated_at: string;
};

export type SocialLinks = {
  twitter?: string;
  instagram?: string;
  linkedin?: string;
  youtube?: string;
  website?: string;
};

export type Promotion = {
  id: string;
  booking_id: string;
  user_id: string;
  slot_id: number;
  title: string;
  description: string;
  category: PromotionCategory;
  image_url: string | null;
  cta_text: string;
  destination_url: string;
  advertiser_name: string | null;
  social_links: SocialLinks;
  moderation_status: ModerationStatus;
  moderation_note: string | null;
  created_at: string;
  updated_at: string;
};

export type SlotPromotionPayload = {
  id: string;
  bookingId: string;
  title: string;
  description: string;
  imageUrl: string | null;
  ctaText: string;
  destinationUrl: string;
  category: PromotionCategory;
  advertiserName: string | null;
  socialLinks: SocialLinks;
};

export type SlotDisplay = {
  slot_id: number;
  is_available: boolean;
  promotion: SlotPromotionPayload | null;
  start_at: string | null;
  end_at: string | null;
  updated_at: string;
};

export type Payment = {
  id: string;
  booking_id: string;
  user_id: string;
  razorpay_order_id: string;
  razorpay_payment_id: string | null;
  status: "created" | "paid" | "failed" | "refunded";
  amount_paise: number;
  currency: string;
};

export type OccupancyRow = {
  id: string;
  slot_id: number;
  start_at: string;
  end_at: string;
  status: BookingStatus;
};

export type Notification = {
  id: string;
  user_id: string;
  type: string;
  title: string;
  body: string;
  read_at: string | null;
  metadata: Json;
  created_at: string;
};

export type BookingWithPromotion = Booking & {
  promotions: Promotion | Promotion[] | null;
  slots?: Slot | Slot[] | null;
};
