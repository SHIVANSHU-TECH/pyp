import { createAdminClient } from "@/lib/supabase/admin";

export async function notifyUser(input: {
  userId: string;
  type: string;
  title: string;
  body: string;
  emailOnly?: boolean;
  metadata?: Record<string, unknown>;
}) {
  const admin = createAdminClient();
  if (!input.emailOnly) await admin.from("notifications").insert({
    user_id: input.userId,
    type: input.type,
    title: input.title,
    body: input.body,
    metadata: input.metadata ?? {},
  });

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) return;

  const { data: profile } = await admin
    .from("profiles")
    .select("email")
    .eq("id", input.userId)
    .maybeSingle();

  const email = (profile as { email?: string } | null)?.email;
  if (!email) return;

  try {
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [email],
        subject: input.title,
        text: input.body,
      }),
    });
  } catch {
    // In-app notification is the source of truth; email is best-effort.
  }
}
