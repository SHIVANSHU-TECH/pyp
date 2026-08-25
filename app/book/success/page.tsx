import Link from "next/link";
import { Button } from "@/components/ui/button";

export default async function BookSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ booking?: string }>;
}) {
  const { booking } = await searchParams;
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <h1 className="display text-4xl">Booking confirmed</h1>
      <p className="mt-4 text-zinc-600">
        Payment was verified. Your promotion will go live automatically at the scheduled start time.
      </p>
      {booking ? <p className="mt-2 font-mono text-xs text-zinc-400">{booking}</p> : null}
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
