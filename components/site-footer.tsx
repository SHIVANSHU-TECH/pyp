import Link from "next/link";
import { PRODUCT_NAME, PRODUCT_TAGLINE } from "@/lib/constants";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-zinc-200">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="display font-semibold">{PRODUCT_NAME}</p>
          <p className="mt-1 text-sm text-zinc-600">{PRODUCT_TAGLINE}</p>
        </div>
        <div className="flex flex-wrap gap-4 text-sm text-zinc-600">
          <Link href="/how-it-works">How it works</Link>
          <Link href="/pricing">Pricing</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
        </div>
      </div>
    </footer>
  );
}
