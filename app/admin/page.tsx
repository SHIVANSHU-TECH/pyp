export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatInrFromPaise } from "@/lib/utils";

export default async function AdminPage() {
  try {
    await requireAdmin();
  } catch {
    redirect("/login?next=/admin");
  }

  const admin = createAdminClient();
  const [{ count: users }, { count: bookings }, { data: paid }] = await Promise.all([
    admin.from("profiles").select("id", { count: "exact", head: true }),
    admin.from("bookings").select("id", { count: "exact", head: true }),
    admin.from("bookings").select("total_paise, status"),
  ]);

  const revenue = (paid ?? [])
    .filter((row) => ["PAID", "CONFIRMED", "ACTIVE", "COMPLETED"].includes(row.status))
    .reduce((sum, row) => sum + (row.total_paise ?? 0), 0);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <h1 className="display text-4xl">Admin</h1>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <div className="rounded-3xl border border-zinc-200 bg-white p-6">
          <p className="text-xs uppercase tracking-[0.18em] text-zinc-500">Users</p>
          <p className="mt-2 text-3xl font-semibold">{users ?? 0}</p>
        </div>
        <div className="rounded-3xl border border-zinc-200 bg-white p-6">
          <p className="text-xs uppercase tracking-[0.18em] text-zinc-500">Bookings</p>
          <p className="mt-2 text-3xl font-semibold">{bookings ?? 0}</p>
        </div>
        <div className="rounded-3xl border border-zinc-200 bg-white p-6">
          <p className="text-xs uppercase tracking-[0.18em] text-zinc-500">Revenue</p>
          <p className="mt-2 text-3xl font-semibold">{formatInrFromPaise(revenue)}</p>
        </div>
      </div>
    </div>
  );
}
