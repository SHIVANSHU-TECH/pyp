export function jsonOk<T>(data: T, status = 200) {
  return Response.json(data, { status });
}

export function jsonError(message: string, status = 400, extra?: Record<string, unknown>) {
  return Response.json({ error: message, ...extra }, { status });
}

export function rpcMessage(error: { message?: string } | null): string {
  const message = error?.message ?? "";
  if (message.includes("SLOT_UNAVAILABLE")) return "This slot is no longer available for the selected time.";
  if (message.includes("START_IN_PAST")) return "Start time must be in the future.";
  if (message.includes("INVALID_RANGE")) return "End time must be after start time.";
  if (message.includes("DURATION_TOO_SHORT")) return "That booking is shorter than the minimum duration.";
  if (message.includes("DURATION_TOO_LONG")) return "That booking exceeds the maximum duration.";
  if (message.includes("SLOT_NOT_FOUND")) return "That promotional slot was not found.";
  if (message.includes("BOOKING_NOT_FOUND")) return "Booking not found.";
  if (message.includes("BOOKING_NOT_PAYABLE")) return "This booking can no longer be paid.";
  if (message.includes("PROMOTION_NOT_FOUND")) return "This promotion is not available.";
  return message || "Something went wrong. Please try again.";
}

export function isAllowedOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  const app = process.env.NEXT_PUBLIC_APP_URL;
  if (!app) return true;
  try {
    return origin === new URL(app).origin;
  } catch {
    return true;
  }
}
