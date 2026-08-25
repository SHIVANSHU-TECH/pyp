import Link from "next/link";
import { SlotBoard } from "@/components/home/slot-board";
import { StatsBar } from "@/components/home/stats-bar";
import { Button } from "@/components/ui/button";
import { getHomepageSlots, getPlatformStats } from "@/lib/data/homepage";
import { formatInrFromPaise } from "@/lib/utils";
import {
  DEFAULT_PRICING,
  PRODUCT_NAME,
  PRODUCT_SUBHEADLINE,
  PRODUCT_TAGLINE,
  PROHIBITED_CONTENT_SUMMARY,
} from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [slots, stats] = await Promise.all([getHomepageSlots(), getPlatformStats()]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 md:py-16">
      <section className="max-w-3xl">
        <p className="text-xs uppercase tracking-[0.28em] text-zinc-500">{PRODUCT_TAGLINE}</p>
        <h1 className="display mt-3 text-5xl leading-[0.95] md:text-7xl">{PRODUCT_NAME}.</h1>
        <p className="mt-5 max-w-xl text-lg text-zinc-600">{PRODUCT_SUBHEADLINE}</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild variant="lime" size="lg">
            <Link href="/book">Book a promotion</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/how-it-works">How it works</Link>
          </Button>
        </div>
        <StatsBar initialOnline={stats.online} initialToday={stats.visitorsToday} />
      </section>

      <section id="slots" className="mt-14">
        <div className="mb-6 flex items-end justify-between gap-4">
          <div>
            <h2 className="display text-3xl">Three slots. Real scarcity.</h2>
            <p className="mt-2 text-sm text-zinc-600">
              Only currently live promotions appear here. Everything else is waiting for its window.
            </p>
          </div>
        </div>
        <SlotBoard initial={slots} />
      </section>

      <section className="mt-20 grid gap-8 md:grid-cols-3">
        {[
          { n: "01", t: "Pick a slot", d: "Three homepage boards. Choose the one you want and a future time window." },
          { n: "02", t: "Pay for time", d: "Pricing is calculated on the server. Payment is verified before anything goes live." },
          { n: "03", t: "Go live automatically", d: "When your window starts, the board updates. When it ends, it disappears." },
        ].map((item) => (
          <div key={item.n} className="rounded-3xl border border-zinc-200 bg-white p-6">
            <p className="font-mono text-xs text-zinc-400">{item.n}</p>
            <h3 className="mt-3 text-xl font-semibold">{item.t}</h3>
            <p className="mt-2 text-sm text-zinc-600">{item.d}</p>
          </div>
        ))}
      </section>

      <section className="mt-16 rounded-[32px] bg-zinc-950 p-8 text-white md:p-12">
        <h2 className="display text-3xl">Time, not permanence.</h2>
        <p className="mt-3 max-w-2xl text-zinc-300">
          {formatInrFromPaise(DEFAULT_PRICING.hourlyRatePaise)}/hour · {formatInrFromPaise(DEFAULT_PRICING.dailyRatePaise)}/day ·{" "}
          {formatInrFromPaise(DEFAULT_PRICING.threeDayRatePaise)}/3 days · {formatInrFromPaise(DEFAULT_PRICING.sevenDayRatePaise)}/7 days.
        </p>
        <Button asChild variant="lime" className="mt-6">
          <Link href="/pricing">See pricing</Link>
        </Button>
      </section>

      <section className="mt-16">
        <h2 className="display text-2xl">Not allowed</h2>
        <ul className="mt-4 grid gap-2 text-sm text-zinc-600 md:grid-cols-2">
          {PROHIBITED_CONTENT_SUMMARY.map((item) => (
            <li key={item}>— {item}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
