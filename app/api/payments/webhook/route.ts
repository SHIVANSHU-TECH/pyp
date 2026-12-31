import { notifyUser } from "@/lib/notifications";
import { createAdminClient } from "@/lib/supabase/admin";
import { getRazorpay, verifyWebhookSignature } from "@/lib/razorpay";
import { jsonError, jsonOk, rpcMessage } from "@/lib/http";

export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";
  if (!verifyWebhookSignature(raw, signature)) {
    return jsonError("Invalid webhook signature", 400);
  }

  const event = JSON.parse(raw) as {
    event?: string;
    payload?: {
      payment?: { entity?: { id?: string; order_id?: string; notes?: { bookingId?: string } } };
      order?: { entity?: { id?: string; notes?: { bookingId?: string } } };
    };
  };

  const payment = event.payload?.payment?.entity;
  const orderId = payment?.order_id ?? event.payload?.order?.entity?.id;
  if (!orderId || !['payment.captured', 'order.paid', 'payment.failed'].includes(event.event || '')) {
    return jsonOk({ ok: true, ignored: true });
  }

  const admin = createAdminClient();
  const eventId = request.headers.get("x-razorpay-event-id") || [event.event, orderId, payment?.id].join("-");
  const previous = await admin.from("processed_webhooks").select("event_id").eq("event_id", eventId).maybeSingle();
  if (previous.error) return jsonError("Retry webhook later", 503);
  if (previous.data) return jsonOk({ ok: true, duplicate: true });

  const lookup = await admin.from("bookings").select("id,user_id,total_paise,currency")
    .eq("razorpay_order_id", orderId).maybeSingle();
  if (lookup.error || !lookup.data) return jsonError("Order not linked yet", 503);
  const booking = lookup.data;

  if (event.event === "payment.failed") {
    // A failed attempt can be followed by a successful retry on the same order.
    // Let the original hold expire normally. Never downgrade a captured payment.
    const result = await admin.from("payments").update({ status: "failed", raw_payload: event })
      .eq("razorpay_order_id", orderId).eq("status", "created");
    if (result.error) return jsonError("Please retry", 503);
  } else {
    try {
      const api = getRazorpay();
      const paid = payment?.id ? await api.payments.fetch(payment.id) :
        (await api.orders.fetchPayments(orderId)).items.find(item => item.status === 'captured');
      if (!paid || paid.status !== "captured" || paid.order_id !== orderId ||
          paid.currency !== booking.currency || Number(paid.amount) !== Number(booking.total_paise)) {
        return jsonError("Payment reconciliation pending", 503);
      }
      const { data, error } = await admin.rpc("confirm_booking_paid", {
        p_booking_id: booking.id,
        p_order_id: orderId,
        p_payment_id: paid.id,
        p_signature: signature,
        p_payload: event,
      });
      if (error) return jsonError(rpcMessage(error), 503);
    if (data?.idempotent === false) {
      await notifyUser({userId: booking.user_id, emailOnly: true, type: 'booking_confirmed',
        title: 'Payment received', body: 'Check your Promote Yourself dashboard for the booking schedule and moderation status.'
      }).catch(() => undefined);
    }
    } catch { return jsonError("Please retry payment verification", 503); }
  }
  // Record success last. A temporary DB or gateway failure must remain retryable.
  const saved = await admin.from("processed_webhooks").insert({event_id: eventId, event_type: event.event});
  if (saved.error && saved.error.code !== "23505") return jsonError("Please retry", 503);
  return jsonOk({ ok: true });
}
