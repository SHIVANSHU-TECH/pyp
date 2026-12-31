import { getSettings, ratesFromSettings } from "@/lib/settings";
import Link from "next/link";
import { SlotBoard } from "@/components/home/slot-board";
import { StatsBar } from "@/components/home/stats-bar";
import { Button } from "@/components/ui/button";
import { getHomepageSlots, getPlatformStats } from "@/lib/data/homepage";
import { formatInrFromPaise } from "@/lib/utils";
import {

  PRODUCT_NAME,
  PRODUCT_SUBHEADLINE,
  PRODUCT_TAGLINE,
  PROHIBITED_CONTENT_SUMMARY,
} from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [slots, stats, settings] = await Promise.all([getHomepageSlots(), getPlatformStats(), getSettings()]);
  const rates = ratesFromSettings(settings);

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
            <h2 className="display text-3xl">Homepage placements</h2>
            <p className="mt-2 text-sm text-zinc-600">
              Only currently live promotions appear here. Everything else is waiting for its window.
            </p>
          </div>
        </div>
        <SlotBoard initial={slots} hourlyRate={rates.hourlyRatePaise} dailyRate={rates.dailyRatePaise} />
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
        <h2 className="display text-3xl">Choose how long to appear</h2>
        <p className="mt-3 max-w-2xl text-zinc-300">
          {formatInrFromPaise(rates.hourlyRatePaise)}/hour · {formatInrFromPaise(rates.dailyRatePaise)}/day ·{" "}
          {formatInrFromPaise(rates.threeDayRatePaise)}/3 days · {formatInrFromPaise(rates.sevenDayRatePaise)}/7 days.
        </p>
        <Button asChild variant="lime" className="mt-6">
          <Link href="/book">Choose a time</Link>
        </Button>
      </section>

      <section className="mt-8 rounded-3xl border border-zinc-200 p-6">
        <h2 className="display text-2xl">Planning several placements?</h2>
        <p className="my-3 text-zinc-600">Email us for a campaign estimate. A booking buys display time. Views, clicks and sales are not guaranteed. Confirm your slot through Razorpay.</p>
        <a className="font-semibold underline" href="mailto:shivanshushukla2022@gmail.com?subject=Promote%20Yourself%20campaign%20enquiry&amp;body=Brand%3A%20%0ADates%20and%20times%20IST%3A%20%0ABudget%3A%20">Request a campaign estimate →</a>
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
