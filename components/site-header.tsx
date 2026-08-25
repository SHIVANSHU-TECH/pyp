"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { PRODUCT_NAME } from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/browser-config";

export function SiteHeader({
  initialEmail,
  isAdmin,
}: {
  initialEmail?: string | null;
  isAdmin?: boolean;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [email, setEmail] = useState(initialEmail ?? null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!isSupabaseBrowserConfigured()) return;
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      setEmail(session?.user.email ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function logout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    setEmail(null);
    router.push("/");
    router.refresh();
  }

  const links = [
    { href: "/", label: "Home" },
    { href: "/how-it-works", label: "How it works" },
    { href: "/pricing", label: "Pricing" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-[#f4efe6]/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2">
          <span className="grid grid-cols-3 gap-0.5">
            <span className="h-2 w-2 rounded-[2px] bg-zinc-950" />
            <span className="h-2 w-2 rounded-[2px] bg-lime-400" />
            <span className="h-2 w-2 rounded-[2px] bg-zinc-950" />
          </span>
          <span className="display text-lg font-semibold tracking-tight">{PRODUCT_NAME}</span>
        </Link>
        <nav className="hidden items-center gap-6 text-sm md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={pathname === link.href ? "font-medium" : "text-zinc-600 hover:text-zinc-950"}
            >
              {link.label}
            </Link>
          ))}
          {email ? (
            <>
              <Link href="/dashboard" className={pathname.startsWith("/dashboard") ? "font-medium" : "text-zinc-600"}>
                Dashboard
              </Link>
              {isAdmin ? (
                <Link href="/admin" className={pathname.startsWith("/admin") ? "font-medium" : "text-zinc-600"}>
                  Admin
                </Link>
              ) : null}
              <button type="button" onClick={logout} className="text-zinc-600 hover:text-zinc-950">
                Log out
              </button>
            </>
          ) : (
            <Link href="/login">Log in</Link>
          )}
          <Button asChild size="sm" variant="lime">
            <Link href="/book">Book a slot</Link>
          </Button>
        </nav>
        <button type="button" className="md:hidden" onClick={() => setOpen((v) => !v)} aria-label="Menu">
          Menu
        </button>
      </div>
      {open ? (
        <div className="space-y-3 border-t border-zinc-200 px-4 py-4 md:hidden">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="block" onClick={() => setOpen(false)}>
              {link.label}
            </Link>
          ))}
          {email ? (
            <>
              <Link href="/dashboard" onClick={() => setOpen(false)}>
                Dashboard
              </Link>
              <button type="button" onClick={logout}>
                Log out
              </button>
            </>
          ) : (
            <Link href="/login">Log in</Link>
          )}
        </div>
      ) : null}
    </header>
  );
}
