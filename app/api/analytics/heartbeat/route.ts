import { createAdminClient, isSupabaseConfigured } from "@/lib/supabase/admin";
import { heartbeatSchema } from "@/lib/validation";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { getDeviceCategory } from "@/lib/utils";
import { isAllowedOrigin, jsonError, jsonOk, rpcMessage } from "@/lib/http";

export async function POST(request: Request) {
  if (!isAllowedOrigin(request)) return jsonError("Forbidden", 403);
  const ip = clientIp(request.headers);
  const limited = rateLimit(`hb:${ip}`, 30, 20_000);
  if (!limited.ok) return jsonError("Slow down", 429);

  if (!isSupabaseConfigured()) {
    return jsonOk({ online: 0, visitorsToday: 0 });
  }

  const body = heartbeatSchema.safeParse(await request.json().catch(() => ({})));
  if (!body.success) return jsonError("Invalid heartbeat", 400);

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("heartbeat_visitor", {
    p_session_id: body.data.sessionId,
    p_visitor_id: body.data.visitorId,
    p_page: body.data.page,
    p_promotion_id: body.data.promotionId ?? null,
    p_device_category: getDeviceCategory(request.headers.get("user-agent")),
    p_is_new_page_view: body.data.isNewPageView ?? false,
  });
  if (error) return jsonError(rpcMessage(error), 400);
  const parsed = (data ?? {}) as { online?: number; visitorsToday?: number };
  return jsonOk({
    online: Number(parsed.online ?? 0),
    visitorsToday: Number(parsed.visitorsToday ?? 0),
  });
}
