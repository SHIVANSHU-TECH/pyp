import { DEFAULT_PRICING } from "@/lib/constants";
import { formatInrFromPaise } from "@/lib/utils";

export default function PricingPage() {
  const rows = [
    ["Hourly", formatInrFromPaise(DEFAULT_PRICING.hourlyRatePaise)],
    ["Daily", formatInrFromPaise(DEFAULT_PRICING.dailyRatePaise)],
    ["3 days", formatInrFromPaise(DEFAULT_PRICING.threeDayRatePaise)],
    ["7 days", formatInrFromPaise(DEFAULT_PRICING.sevenDayRatePaise)],
  ];
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="display text-5xl">Pricing</h1>
      <p className="mt-4 text-zinc-600">
        You pay for time, not permanence. The cheapest eligible package is applied automatically.
      </p>
      <div className="mt-10 divide-y rounded-3xl border border-zinc-200 bg-white">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-center justify-between px-6 py-5">
            <span>{label}</span>
            <span className="font-semibold">{value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
