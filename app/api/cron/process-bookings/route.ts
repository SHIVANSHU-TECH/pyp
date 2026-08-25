import { createAdminClient, isSupabaseConfigured } from "@/lib/supabase/admin";
import { jsonError, jsonOk, rpcMessage } from "@/lib/http";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization");
  if (!secret || auth !== `Bearer ${secret}`) {
    return jsonError("Unauthorized", 401);
  }
  if (!isSupabaseConfigured()) return jsonOk({ skipped: true });
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("process_booking_lifecycle");
  if (error) return jsonError(rpcMessage(error), 500);
  return jsonOk(data);
}
