export const dynamic = "force-dynamic";

import { Suspense } from "react";
import { BookingWizard } from "@/components/booking/booking-wizard";
import { requireUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function BookPage() {
  try {
    await requireUser();
  } catch {
    redirect("/login?next=/book");
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="display text-4xl">Book a promotion</h1>
      <p className="mt-2 text-zinc-600">Choose a slot, a window, and the story you want people to see.</p>
      <div className="mt-8">
        <Suspense>
          <BookingWizard />
        </Suspense>
      </div>
    </div>
  );
}
