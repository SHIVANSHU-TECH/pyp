import { createAdminClient, isSupabaseConfigured } from "@/lib/supabase/admin";
import { jsonError, jsonOk } from "@/lib/http";
import { processBookingLifecycle } from "@/lib/lifecycle";
import type { OccupancyRow } from "@/types/database";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const slotId = Number(url.searchParams.get("slotId"));
  if (!slotId) return jsonError("slotId is required");
  if (!isSupabaseConfigured()) return jsonError("Booking storage unavailable.", 503);

  await processBookingLifecycle();
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("slot_occupancy")
    .select("*")
    .eq("slot_id", slotId)
    .order("start_at");
  if (error) return jsonError(error.message, 400);
  return jsonOk({ occupancy: (data ?? []) as OccupancyRow[] });
}
