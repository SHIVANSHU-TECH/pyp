import { DEFAULT_PRICING, DEFAULT_TIMEZONE, SLOT_COUNT } from "@/lib/constants";
import { createAdminClient, isSupabaseConfigured } from "@/lib/supabase/admin";
import type { PlatformSettings } from "@/types/database";

export type AppSettings = PlatformSettings;

const FALLBACK: AppSettings = {
  id: 1,
  slot_count: SLOT_COUNT,
  currency: DEFAULT_PRICING.currency,
  timezone: DEFAULT_TIMEZONE,
  min_booking_minutes: DEFAULT_PRICING.minBookingMinutes,
  max_booking_minutes: DEFAULT_PRICING.maxBookingMinutes,
  tax_bps: DEFAULT_PRICING.taxBps,
  hourly_rate_paise: DEFAULT_PRICING.hourlyRatePaise,
  daily_rate_paise: DEFAULT_PRICING.dailyRatePaise,
  three_day_rate_paise: DEFAULT_PRICING.threeDayRatePaise,
  seven_day_rate_paise: DEFAULT_PRICING.sevenDayRatePaise,
  payment_hold_minutes: DEFAULT_PRICING.paymentHoldMinutes,
  presence_ttl_seconds: DEFAULT_PRICING.presenceTtlSeconds,
  moderation_required: false,
};

export async function getSettings(): Promise<AppSettings> {
  if (!isSupabaseConfigured()) return FALLBACK;
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("platform_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();
    if (error || !data) return FALLBACK;
    return data as AppSettings;
  } catch {
    return FALLBACK;
  }
}

export function ratesFromSettings(settings: AppSettings) {
  return {
    hourlyRatePaise: settings.hourly_rate_paise,
    dailyRatePaise: settings.daily_rate_paise,
    threeDayRatePaise: settings.three_day_rate_paise,
    sevenDayRatePaise: settings.seven_day_rate_paise,
    taxBps: settings.tax_bps,
  };
}
