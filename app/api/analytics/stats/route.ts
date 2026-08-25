import { createAdminClient, isSupabaseConfigured } from "@/lib/supabase/admin";
import { jsonOk } from "@/lib/http";
import { processBookingLifecycle } from "@/lib/lifecycle";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return jsonOk({ online: 0, visitorsToday: 0 });
  }
  await processBookingLifecycle();
  const admin = createAdminClient();
  const { data } = await admin.rpc("get_platform_stats");
  const parsed = (data ?? {}) as { online?: number; visitorsToday?: number };
  return jsonOk({
    online: Number(parsed.online ?? 0),
    visitorsToday: Number(parsed.visitorsToday ?? 0),
  });
}
