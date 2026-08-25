import { NextRequest } from "next/server";
import { createAdminClient, isSupabaseConfigured } from "@/lib/supabase/admin";
import { readVisitorCookies } from "@/lib/visitor";
import { getDeviceCategory } from "@/lib/utils";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const fallback = new URL("/", request.url);
  if (!isSupabaseConfigured()) return Response.redirect(fallback);

  const { visitorId, sessionId } = readVisitorCookies(request.headers.get("cookie"));
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("record_click", {
    p_visitor_id: visitorId ?? "anon",
    p_session_id: sessionId ?? "anon",
    p_promotion_id: id,
    p_referrer: request.headers.get("referer"),
    p_device_category: getDeviceCategory(request.headers.get("user-agent")),
  });
  if (error || !data) return Response.redirect(fallback);
  return Response.redirect(String(data), 302);
}
