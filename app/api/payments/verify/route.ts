import { notifyUser } from "@/lib/notifications";
import { requireUser, AuthError } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { verifyCheckoutSignature, getRazorpay } from "@/lib/razorpay";

import { isAllowedOrigin, jsonError, jsonOk, rpcMessage } from "@/lib/http";
import { z } from "zod";

const schema = z.object({
  bookingId: z.string().uuid(),
  razorpay_order_id: z.string().min(4),
  razorpay_payment_id: z.string().min(4),
  razorpay_signature: z.string().min(8),
});

export async function POST(request: Request) {
  if (!isAllowedOrigin(request)) return jsonError("Forbidden", 403);
  try {
    const user = await requireUser();
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return jsonError("Invalid payment payload", 400);

    const valid = verifyCheckoutSignature({
      orderId: parsed.data.razorpay_order_id,
      paymentId: parsed.data.razorpay_payment_id,
      signature: parsed.data.razorpay_signature,
    });
    if (!valid) return jsonError("Payment signature is invalid.", 400);

    const admin = createAdminClient();
    const { data: booking } = await admin
      .from("bookings")
      .select("id, user_id, razorpay_order_id, total_paise, currency")
      .eq("id", parsed.data.bookingId)
      .maybeSingle();
    if (!booking || booking.user_id !== user.id) return jsonError("Booking not found", 404);
    if (!booking.razorpay_order_id || booking.razorpay_order_id !== parsed.data.razorpay_order_id) {
      return jsonError("Order mismatch", 400);
    }

    const payment = await getRazorpay().payments.fetch(parsed.data.razorpay_payment_id);
    if (payment.order_id !== booking.razorpay_order_id || payment.currency !== booking.currency ||
        Number(payment.amount) !== Number(booking.total_paise) || payment.status !== 'captured') {
      return jsonError('Payment has not been confirmed. Check your dashboard before retrying.', 409);
    }
    const { data, error } = await admin.rpc("confirm_booking_paid", {
      p_booking_id: parsed.data.bookingId,
      p_order_id: parsed.data.razorpay_order_id,
      p_payment_id: parsed.data.razorpay_payment_id,
      p_signature: parsed.data.razorpay_signature,
      p_payload: parsed.data,
    });
    if (error) return jsonError(rpcMessage(error), 400);


    if (data?.idempotent === false) {
      await notifyUser({userId: booking.user_id, emailOnly: true, type: 'booking_confirmed',
        title: 'Payment received', body: 'Check your Promote Yourself dashboard for the booking schedule and moderation status.'
      }).catch(() => undefined);
    }

    return jsonOk({ ok: true, result: data });
  } catch (error) {
    if (error instanceof AuthError) return jsonError(error.message, error.status);
    return jsonError("Could not verify payment", 400);
  }
}
