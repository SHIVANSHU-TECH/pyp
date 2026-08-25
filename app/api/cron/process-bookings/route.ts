import { jsonError, jsonOk } from "@/lib/http";
import { processBookingLifecycle } from "@/lib/lifecycle";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization");
  if (!secret || auth !== `Bearer ${secret}`) {
    return jsonError("Unauthorized", 401);
  }
  const result = await processBookingLifecycle(true);
  if ("error" in result && result.error) return jsonError(result.error, 500);
  return jsonOk(result);
}
