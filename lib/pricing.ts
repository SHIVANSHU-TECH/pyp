import { DEFAULT_PRICING } from "@/lib/constants";

export type PricingRates = {
  hourlyRatePaise: number;
  dailyRatePaise: number;
  threeDayRatePaise: number;
  sevenDayRatePaise: number;
  taxBps: number;
};

export type PriceBreakdown = {
  durationMinutes: number;
  billedHours: number;
  amountPaise: number;
  taxPaise: number;
  totalPaise: number;
  currency: string;
};

/**
 * Server-side pricing. Must stay in lockstep with
 * public.calculate_price_paise in supabase/schema.sql.
 *
 * Packages apply when duration meets the package length; the cheapest
 * eligible option is used so a 24h booking is ₹99, not 24×₹9.
 */
export function calculatePricePaise(
  startAt: Date,
  endAt: Date,
  rates: PricingRates = DEFAULT_PRICING,
): number {
  const hours = (endAt.getTime() - startAt.getTime()) / 3_600_000;
  if (!(hours > 0) || !Number.isFinite(hours)) {
    throw new Error("INVALID_DURATION");
  }

  let billedHours = Math.ceil(hours - 1e-9);
  if (billedHours < 1) billedHours = 1;

  let price = billedHours * rates.hourlyRatePaise;

  if (hours >= 24) {
    price = Math.min(price, Math.ceil(hours / 24) * rates.dailyRatePaise);
  }
  if (hours >= 72) {
    price = Math.min(price, Math.ceil(hours / 72) * rates.threeDayRatePaise);
  }
  if (hours >= 168) {
    price = Math.min(price, Math.ceil(hours / 168) * rates.sevenDayRatePaise);
  }

  return price;
}

export function priceBreakdown(
  startAt: Date,
  endAt: Date,
  rates: PricingRates = DEFAULT_PRICING,
  currency = "INR",
): PriceBreakdown {
  const durationMinutes = Math.ceil((endAt.getTime() - startAt.getTime()) / 60_000);
  const hours = (endAt.getTime() - startAt.getTime()) / 3_600_000;
  const billedHours = Math.max(1, Math.ceil(hours - 1e-9));
  const amountPaise = calculatePricePaise(startAt, endAt, rates);
  const taxPaise = Math.floor((amountPaise * rates.taxBps) / 10_000);
  return {
    durationMinutes,
    billedHours,
    amountPaise,
    taxPaise,
    totalPaise: amountPaise + taxPaise,
    currency,
  };
}

export function formatDurationLabel(durationMinutes: number): string {
  const hours = durationMinutes / 60;
  if (durationMinutes % (24 * 60) === 0) {
    const days = durationMinutes / (24 * 60);
    return days === 1 ? "1 day" : `${days} days`;
  }
  if (durationMinutes % 60 === 0) {
    return hours === 1 ? "1 hour" : `${hours} hours`;
  }
  const h = Math.floor(durationMinutes / 60);
  const m = durationMinutes % 60;
  if (h === 0) return `${m} minutes`;
  return `${h}h ${m}m`;
}
