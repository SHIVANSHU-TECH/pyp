import { createAdminClient } from "@/lib/supabase/admin";
import { getSessionUser } from "@/lib/auth";
import { reportSchema } from "@/lib/validation";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { isAllowedOrigin, jsonError, jsonOk } from "@/lib/http";
import { readVisitorCookies } from "@/lib/visitor";

export async function POST(request: Request) {
  if (!isAllowedOrigin(request)) return jsonError("Forbidden", 403);
  const limited = rateLimit(`report:${clientIp(request.headers)}`, 8, 60_000);
  if (!limited.ok) return jsonError("Too many reports", 429);

  const parsed = reportSchema.safeParse(await request.json().catch(() => ({})));
  if (!parsed.success) return jsonError("Invalid report", 400);

  const user = await getSessionUser();
  const { visitorId } = readVisitorCookies(request.headers.get("cookie"));
  const admin = createAdminClient();
  const { error } = await admin.from("reports").insert({
    promotion_id: parsed.data.promotionId,
    reporter_user_id: user?.id ?? null,
    reporter_visitor_id: visitorId,
    reason: parsed.data.reason,
    details: parsed.data.details ?? null,
  });
  if (error) return jsonError(error.message, 400);
  return jsonOk({ ok: true });
}
