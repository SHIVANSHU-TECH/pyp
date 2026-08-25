import { getSettings, ratesFromSettings } from "@/lib/settings";
import { priceBreakdown } from "@/lib/pricing";
import { assertValidBookingWindow } from "@/lib/availability";
import { jsonError, jsonOk } from "@/lib/http";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const startAt = new Date(url.searchParams.get("startAt") ?? "");
  const endAt = new Date(url.searchParams.get("endAt") ?? "");
  const settings = await getSettings();
  try {
    assertValidBookingWindow(startAt, endAt, {
      minMinutes: settings.min_booking_minutes,
      maxMinutes: settings.max_booking_minutes,
    });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Invalid window", 400);
  }
  const breakdown = priceBreakdown(startAt, endAt, ratesFromSettings(settings), settings.currency);
  return jsonOk(breakdown);
}
