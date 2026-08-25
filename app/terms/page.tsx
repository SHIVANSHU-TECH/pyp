import { PROHIBITED_CONTENT_SUMMARY } from "@/lib/constants";

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="display text-5xl">Terms</h1>
      <p className="mt-6 text-zinc-600">
        Promote Yourself sells time on three homepage slots. Bookings are confirmed only after payment verification.
        Promotions may be paused or removed for policy violations. No refunds are issued after a window has started
        unless required by law.
      </p>
      <h2 className="mt-10 text-2xl font-semibold">Prohibited content</h2>
      <ul className="mt-4 space-y-2 text-zinc-600">
        {PROHIBITED_CONTENT_SUMMARY.map((item) => (
          <li key={item}>— {item}</li>
        ))}
      </ul>
    </div>
  );
}
