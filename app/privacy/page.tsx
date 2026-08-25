export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="display text-5xl">Privacy</h1>
      <p className="mt-6 text-zinc-600">
        We store accounts, bookings, and promotions in Supabase. Visitor analytics use anonymous visitor and session IDs
        in cookies, plus page, device class, and timestamps. We do not sell personal data. Payment details are handled by
        Razorpay.
      </p>
    </div>
  );
}
