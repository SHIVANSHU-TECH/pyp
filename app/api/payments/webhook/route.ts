import { createAdminClient } from "@/lib/supabase/admin";
import { verifyWebhookSignature } from "@/lib/razorpay";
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

  const eventId = request.headers.get("x-razorpay-event-id") ?? `${event.event}-${Date.now()}`;
  const admin = createAdminClient();
  const { error: dup } = await admin.from("processed_webhooks").insert({
    event_id: eventId,
    event_type: event.event ?? "unknown",
  });
  if (dup) return jsonOk({ ok: true, duplicate: true });

  const payment = event.payload?.payment?.entity;
  const order = event.payload?.order?.entity;
  const orderId = payment?.order_id ?? order?.id;
  const bookingId = payment?.notes?.bookingId ?? order?.notes?.bookingId;
  if (!orderId) return jsonOk({ ok: true, ignored: true });

  let resolvedBookingId = bookingId;
  if (!resolvedBookingId) {
    const { data } = await admin
      .from("bookings")
      .select("id")
      .eq("razorpay_order_id", orderId)
      .maybeSingle();
    resolvedBookingId = data?.id;
  }
  if (!resolvedBookingId) return jsonOk({ ok: true, ignored: true });

  if (event.event === "payment.captured" || event.event === "order.paid") {
    const { error } = await admin.rpc("confirm_booking_paid", {
      p_booking_id: resolvedBookingId,
      p_order_id: orderId,
      p_payment_id: payment?.id ?? `wh_${orderId}`,
      p_signature: signature,
      p_payload: event,
    });
    if (error) return jsonError(rpcMessage(error), 400);
  }

  if (event.event === "payment.failed") {
    await admin
      .from("bookings")
      .update({ status: "PAYMENT_FAILED" })
      .eq("id", resolvedBookingId)
      .eq("status", "PENDING_PAYMENT");
    await admin
      .from("payments")
      .update({ status: "failed", raw_payload: event })
      .eq("razorpay_order_id", orderId);
  }

  return jsonOk({ ok: true });
}
