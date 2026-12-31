import { getSettings, ratesFromSettings } from "@/lib/settings";
export const dynamic = "force-dynamic";
import { formatInrFromPaise } from "@/lib/utils";

export default async function PricingPage() {
  const rates = ratesFromSettings(await getSettings());
  const rows = [
    ["Hourly", formatInrFromPaise(rates.hourlyRatePaise)],
    ["Daily", formatInrFromPaise(rates.dailyRatePaise)],
    ["3 days", formatInrFromPaise(rates.threeDayRatePaise)],
    ["7 days", formatInrFromPaise(rates.sevenDayRatePaise)],
  ];
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="display text-5xl">Pricing</h1>
      <p className="mt-4 text-zinc-600">
        Choose a display window. The final booking total includes any applicable tax. Traffic and sales vary.
      </p>
      <div className="mt-10 divide-y rounded-3xl border border-zinc-200 bg-white">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between px-6 py-5">
            <span>{label}</span>
            <span className="font-semibold">{value}</span>
          </div>
        ))}
      </div>
      <a href="/book" className="mt-8 inline-block rounded-full bg-zinc-950 px-6 py-3 font-semibold text-white">Choose your slot →</a>
    </div>
  );
}
