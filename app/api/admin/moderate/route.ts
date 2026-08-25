import { requireAdmin, AuthError } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { notifyUser } from "@/lib/notifications";
import { isAllowedOrigin, jsonError, jsonOk } from "@/lib/http";
import { z } from "zod";

const schema = z.object({
  promotionId: z.string().uuid(),
  action: z.enum(["approve", "reject", "pause", "remove"]),
  note: z.string().max(500).optional(),
});

const map = {
  approve: "approved",
  reject: "rejected",
  pause: "paused",
  remove: "removed",
} as const;

export async function POST(request: Request) {
  if (!isAllowedOrigin(request)) return jsonError("Forbidden", 403);
  try {
    const { user } = await requireAdmin();
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return jsonError("Invalid moderation payload", 400);

    const admin = createAdminClient();
    const { data: promotion } = await admin
      .from("promotions")
      .select("id, user_id, slot_id")
      .eq("id", parsed.data.promotionId)
      .maybeSingle();
    if (!promotion) return jsonError("Promotion not found", 404);

    const status = map[parsed.data.action];
    await admin
      .from("promotions")
      .update({
        moderation_status: status,
        moderation_note: parsed.data.note ?? null,
      })
      .eq("id", parsed.data.promotionId);

    await admin.from("admin_actions").insert({
      admin_id: user.id,
      action: parsed.data.action,
      target_type: "promotion",
      target_id: parsed.data.promotionId,
      metadata: { note: parsed.data.note ?? null },
    });

    await admin.rpc("refresh_slot_display", { p_slot_id: promotion.slot_id });
    await notifyUser({
      userId: promotion.user_id,
      type: "moderation",
      title: `Promotion ${status}`,
      body: parsed.data.note || `Your promotion was marked ${status}.`,
      metadata: { promotionId: promotion.id, status },
    }).catch(() => undefined);

    return jsonOk({ ok: true });
  } catch (error) {
    if (error instanceof AuthError) return jsonError(error.message, error.status);
    return jsonError("Moderation failed", 400);
  }
}
