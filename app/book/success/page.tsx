import { requireUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default async function BookSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ booking?: string }>;
}) {
  const { booking } = await searchParams;
  let confirmed = false;
  if (booking && typeof booking === 'string') {
    try {
      const user = await requireUser();
      const { data } = await createAdminClient().from('bookings').select('status').eq('id', booking).eq('user_id', user.id).maybeSingle();
      confirmed = !!data && ['CONFIRMED','ACTIVE','COMPLETED'].includes(data.status);
    } catch { confirmed = false; }
  }
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="display text-4xl">{confirmed ? 'Booking confirmed' : 'Check booking status'}</h1>
      <p className="mt-4 text-zinc-600">
        {confirmed ? 'Open your dashboard for the schedule and moderation status.' : 'We cannot confirm this booking here. Check the dashboard before making another payment.'}
      </p>
      {confirmed && booking ? <p className="mt-2 font-mono text-xs text-zinc-400">{booking}</p> : null}
      <div className="mt-8 flex justify-center gap-3">
        <Button asChild variant="lime">
          <Link href="/dashboard">Go to dashboard</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/">Back home</Link>
        </Button>
      </div>
    </div>
  );
}
