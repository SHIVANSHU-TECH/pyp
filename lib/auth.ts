import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Profile } from "@/types/database";

export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return adminEmails().includes(email.toLowerCase());
}

export async function getSessionUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
}

export async function getProfile(): Promise<Profile | null> {
  const user = await getSessionUser();
  if (!user) return null;

  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  const profile = data as Profile | null;
  if (profile && isAdminEmail(user.email) && profile.role !== "admin") {
    try {
      const admin = createAdminClient();
      await admin.from("profiles").update({ role: "admin" }).eq("id", user.id);
      return { ...profile, role: "admin" };
    } catch {
      return { ...profile, role: "admin" };
    }
  }
  return profile;
}

export async function requireUser() {
  const user = await getSessionUser();
  if (!user) {
    throw new AuthError("UNAUTHENTICATED", 401);
  }
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  const profile = await getProfile();
  if (!profile || (profile.role !== "admin" && !isAdminEmail(user.email))) {
    throw new AuthError("FORBIDDEN", 403);
  }
  return { user, profile: { ...profile, role: "admin" as const } };
}

export class AuthError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = "AuthError";
  }
}
