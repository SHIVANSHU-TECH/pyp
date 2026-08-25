import { createAdminClient, isSupabaseConfigured } from "@/lib/supabase/admin";
import { impressionSchema } from "@/lib/validation";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { getDeviceCategory } from "@/lib/utils";
import { isAllowedOrigin, jsonError, jsonOk, rpcMessage } from "@/lib/http";

export async function POST(request: Request) {
  if (!isAllowedOrigin(request)) return jsonError("Forbidden", 403);
  const limited = rateLimit(`imp:${clientIp(request.headers)}`, 40, 60_000);
  if (!limited.ok) return jsonError("Slow down", 429);
  if (!isSupabaseConfigured()) return jsonOk({ recorded: false });

  const body = impressionSchema.safeParse(await request.json().catch(() => ({})));
  if (!body.success) return jsonError("Invalid impression", 400);

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("record_impression", {
    p_visitor_id: body.data.visitorId,
    p_session_id: body.data.sessionId,
    p_promotion_id: body.data.promotionId,
    p_page: body.data.page,
    p_device_category: getDeviceCategory(request.headers.get("user-agent")),
  });
  if (error) return jsonError(rpcMessage(error), 400);
  return jsonOk({ recorded: Boolean(data) });
}
