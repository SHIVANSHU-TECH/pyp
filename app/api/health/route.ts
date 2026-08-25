import { isSupabaseConfigured } from "@/lib/supabase/admin";
import { isRazorpayConfigured } from "@/lib/razorpay";

export async function GET() {
  return Response.json({
    ok: true,
    supabase: isSupabaseConfigured(),
    razorpay: isRazorpayConfigured(),
  });
}
