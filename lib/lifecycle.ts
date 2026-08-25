import { createAdminClient, isSupabaseConfigured } from "@/lib/supabase/admin";

let lastRunAt = 0;
const MIN_INTERVAL_MS = 15_000;

export async function processBookingLifecycle(force = false) {
  if (!isSupabaseConfigured()) return { skipped: true as const };
  const now = Date.now();
  if (!force && now - lastRunAt < MIN_INTERVAL_MS) {
    return { skipped: true as const };
  }
  lastRunAt = now;
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("process_booking_lifecycle");
  if (error) return { skipped: false as const, error: error.message };
  return { skipped: false as const, data };
}
