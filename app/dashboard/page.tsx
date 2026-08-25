export const dynamic = "force-dynamic";

import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatInrFromPaise } from "@/lib/utils";
import { bookingStatusLabel } from "@/lib/booking-states";
import type { Booking, Promotion } from "@/types/database";

export default async function DashboardPage() {
  let user;
  try {
    user = await requireUser();
  } catch {
    redirect("/login?next=/dashboard");
  }

  const supabase = await createClient();
  const { data: bookings } = await supabase
    .from("bookings")
    .select("*, promotions(*)")
    .eq("user_id", user.id)
    .order("start_at", { ascending: false });

  const rows = (bookings ?? []) as Array<Booking & { promotions: Promotion | Promotion[] | null }>;
  const spent = rows
    .filter((row) => ["PAID", "CONFIRMED", "ACTIVE", "COMPLETED"].includes(row.status))
    .reduce((sum, row) => sum + row.total_paise, 0);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="display text-4xl">Dashboard</h1>
          <p className="mt-2 text-zinc-600">Your bookings, spend, and live windows.</p>
        </div>
        <Link href="/book" className="underline">
          Book a slot
        </Link>
      </div>
      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <div className="rounded-3xl border border-zinc-200 bg-white p-6">
          <p className="text-xs uppercase tracking-[0.18em] text-zinc-500">Bookings</p>
          <p className="mt-2 text-3xl font-semibold">{rows.length}</p>
        </div>
        <div className="rounded-3xl border border-zinc-200 bg-white p-6">
          <p className="text-xs uppercase tracking-[0.18em] text-zinc-500">Spent</p>
          <p className="mt-2 text-3xl font-semibold">{formatInrFromPaise(spent)}</p>
        </div>
        <div className="rounded-3xl border border-zinc-200 bg-white p-6">
          <p className="text-xs uppercase tracking-[0.18em] text-zinc-500">Live</p>
          <p className="mt-2 text-3xl font-semibold">{rows.filter((row) => row.status === "ACTIVE").length}</p>
        </div>
      </div>
      <div className="mt-10 overflow-x-auto rounded-3xl border border-zinc-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b text-xs uppercase tracking-[0.16em] text-zinc-500">
              <th className="px-4 py-3">Slot</th>
              <th className="px-4 py-3">Window</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b last:border-0">
                <td className="px-4 py-3">#{row.slot_id}</td>
                <td className="px-4 py-3">
                  {new Date(row.start_at).toLocaleString("en-IN")} – {new Date(row.end_at).toLocaleString("en-IN")}
                </td>
                <td className="px-4 py-3">{bookingStatusLabel(row.status)}</td>
                <td className="px-4 py-3">{formatInrFromPaise(row.total_paise)}</td>
              </tr>
            ))}
            {rows.length === 0 ? (
              <tr>
                <td className="px-4 py-8 text-zinc-500" colSpan={4}>
                  No bookings yet.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
