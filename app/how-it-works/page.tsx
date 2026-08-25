export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="display text-5xl">How it works</h1>
      <ol className="mt-10 space-y-8">
        {[
          ["Pick a slot", "There are only three homepage boards. Scarcity is the product."],
          ["Choose a window", "Book a future hour, day, or week. Overlaps are rejected."],
          ["Pay", "Razorpay collects the fee. The server verifies the signature before confirming."],
          ["Go live automatically", "The promotion appears at start time and comes down at expiry, without a manual publish step."],
          ["Measure", "Impressions, clicks, and presence are counted from real visitors."],
        ].map(([title, body], index) => (
          <li key={title}>
            <p className="font-mono text-xs text-zinc-400">{String(index + 1).padStart(2, "0")}</p>
            <h2 className="mt-2 text-2xl font-semibold">{title}</h2>
            <p className="mt-2 text-zinc-600">{body}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
