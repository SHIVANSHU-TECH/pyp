import { requireUser, AuthError } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { bookingIntentSchema, sanitizePlainText, validatePromotionUrls } from "@/lib/validation";
import { getSettings, ratesFromSettings } from "@/lib/settings";
import { priceBreakdown } from "@/lib/pricing";
import { assertValidBookingWindow } from "@/lib/availability";
import { createRazorpayOrder, isRazorpayConfigured } from "@/lib/razorpay";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { isAllowedOrigin, jsonError, jsonOk, rpcMessage } from "@/lib/http";

export async function POST(request: Request) {
  if (!isAllowedOrigin(request)) return jsonError("Forbidden", 403);
  try {
    const user = await requireUser();
    const limited = rateLimit(`intent:${user.id}:${clientIp(request.headers)}`, 8, 60_000);
    if (!limited.ok) return jsonError("Too many booking attempts", 429);
    if (!isRazorpayConfigured()) {
      return jsonError("Payments are not configured yet.", 503);
    }

    const parsed = bookingIntentSchema.safeParse(await request.json());
    if (!parsed.success) return jsonError("Invalid booking payload", 400, { details: parsed.error.flatten() });

    const input = parsed.data;
    const startAt = new Date(input.startAt);
    const endAt = new Date(input.endAt);
    const settings = await getSettings();
    assertValidBookingWindow(startAt, endAt, {
      minMinutes: settings.min_booking_minutes,
      maxMinutes: settings.max_booking_minutes,
    });
    validatePromotionUrls(input.promotion, process.env.NEXT_PUBLIC_SUPABASE_URL);

    const expected = priceBreakdown(startAt, endAt, ratesFromSettings(settings), settings.currency);
    const admin = createAdminClient();
    const { data, error } = await admin.rpc("create_booking_intent", {
      p_user_id: user.id,
      p_slot_id: input.slotId,
      p_start: startAt.toISOString(),
      p_end: endAt.toISOString(),
      p_timezone: input.timezone,
      p_contact_name: sanitizePlainText(input.contact.name),
      p_contact_email: input.contact.email,
      p_contact_phone: input.contact.phone || null,
      p_title: sanitizePlainText(input.promotion.title),
      p_description: sanitizePlainText(input.promotion.description),
      p_category: input.promotion.category,
      p_image_url: input.promotion.imageUrl || null,
      p_cta_text: sanitizePlainText(input.promotion.ctaText),
      p_destination_url: input.promotion.destinationUrl,
      p_advertiser_name: input.promotion.advertiserName || null,
      p_social_links: input.promotion.socialLinks ?? {},
    });
    if (error || !data) return jsonError(rpcMessage(error), 409);

    const created = data as {
      bookingId: string;
      promotionId: string;
      amountPaise: number;
      taxPaise: number;
      totalPaise: number;
      currency: string;
      paymentExpiresAt: string;
    };

    if (created.totalPaise !== expected.totalPaise) {
      return jsonError("Price mismatch. Please reload and try again.", 409);
    }

    const order = await createRazorpayOrder({
      amountPaise: created.totalPaise,
      currency: created.currency,
      receipt: created.bookingId.replace(/-/g, "").slice(0, 40),
      notes: { bookingId: created.bookingId, userId: user.id },
    });

    const linked = await admin
      .from("bookings")
      .update({ razorpay_order_id: order.id })
      .eq("id", created.bookingId).select("id").single();
    if (linked.error || !linked.data) return jsonError("Could not link your payment order. No charge was made.", 503);

    const stored = await admin.from("payments").insert({
      booking_id: created.bookingId,
      user_id: user.id,
      razorpay_order_id: order.id,
      amount_paise: created.totalPaise,
      currency: created.currency,
      status: "created",
    });

    if (stored.error) return jsonError("Could not save payment details. No charge was made.", 503);
    return jsonOk({
      bookingId: created.bookingId,
      promotionId: created.promotionId,
      orderId: order.id,
      amountPaise: created.totalPaise,
      currency: created.currency,
      keyId: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
      paymentExpiresAt: created.paymentExpiresAt,
      breakdown: expected,
    });
  } catch (error) {
    if (error instanceof AuthError) return jsonError(error.message, error.status);
    return jsonError(error instanceof Error ? error.message : "Could not create booking", 400);
  }
}
