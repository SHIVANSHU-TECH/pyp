"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Countdown } from "@/components/countdown";
import { ImpressionTracker } from "@/components/impression-tracker";
import { formatInrFromPaise } from "@/lib/utils";
import { DEFAULT_PRICING } from "@/lib/constants";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/browser-config";
import type { HomepageSlot } from "@/lib/data/homepage";
import type { SlotDisplay } from "@/types/database";

export function SlotBoard({ initial, hourlyRate = DEFAULT_PRICING.hourlyRatePaise, dailyRate = DEFAULT_PRICING.dailyRatePaise }: { initial: HomepageSlot[]; hourlyRate?: number; dailyRate?: number }) {
  const [slots, setSlots] = useState(initial);

  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    refresh();
    const timer = window.setInterval(refresh, 1000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  useEffect(() => {
    if (!isSupabaseBrowserConfigured()) return;
    const supabase = createClient();
    const channel = supabase
      .channel("slot-display")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "slot_display" },
        (payload) => {
          if (payload.eventType === "DELETE") {
            setSlots(current => current.filter(item => item.slot.id !== payload.old.slot_id));
            return;
          }
          const row = payload.new as SlotDisplay;
          setSlots((current) =>
            current.map((item) =>
              item.slot.id === row.slot_id ? { ...item, display: row } : item,
            ),
          );
        },
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, []);

  const hourly = formatInrFromPaise(hourlyRate);
  const daily = formatInrFromPaise(dailyRate);

  return (
    <div className="grid gap-4 md:grid-cols-3">
      {slots.map(({ slot, display }) => {
        const live = display.promotion && !display.is_available && now !== null &&
          (!display.start_at || Date.parse(display.start_at) <= now) &&
          !!display.end_at && Date.parse(display.end_at) > now;
        return (
          <article
            key={slot.id}
            className="overflow-hidden rounded-[28px] border border-zinc-800 bg-zinc-950 text-white"
          >
            {live && display.promotion ? (
              <ImpressionTracker promotionId={display.promotion.id}>
                <div className="flex min-h-[420px] flex-col p-6">
                  <div className="flex items-center justify-between text-xs uppercase tracking-[0.2em] text-zinc-400">
                    {slot.name}
                    <Badge tone="live">Sponsored</Badge>
                  </div>
                  {display.promotion.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={display.promotion.imageUrl}
                      alt=""
                      className="mt-5 h-28 w-28 rounded-2xl object-cover"
                    />
                  ) : (
                    <div className="mt-5 flex h-28 w-28 items-center justify-center rounded-2xl bg-zinc-800 text-2xl">
                      {display.promotion.title.slice(0, 1)}
                    </div>
                  )}
                  <h3 className="display mt-5 text-2xl font-semibold">{display.promotion.title}</h3>
                  <p className="mt-2 line-clamp-4 text-sm text-zinc-300">{display.promotion.description}</p>
                  <p className="mt-auto pt-6 text-xs text-zinc-400">
                    Ends in {display.end_at ? <Countdown endAt={display.end_at} /> : "—"}
                  </p>
                  <Button asChild className="mt-4 w-full" variant="lime">
                    <a href={`/go/${display.promotion.id}`}>
                      {display.promotion.ctaText} →
                    </a>
                  </Button>
                </div>
              </ImpressionTracker>
            ) : !display.is_available ? (
              <div className="p-6" role="status">{slot.name} · Availability pending. Reload to check this slot.</div>
            ) : (
              <div className="flex min-h-[420px] flex-col p-6">
                <div className="flex items-center justify-between text-xs uppercase tracking-[0.2em] text-zinc-400">
                  {slot.name}
                  <Badge tone="available">Available</Badge>
                </div>
                <h3 className="display mt-8 text-3xl font-semibold">This hour is still open.</h3>
                <p className="mt-3 text-sm text-zinc-300">
                  Promote yourself, your business, product, service, content, or anything you want people to discover.
                </p>
                <p className="mt-6 text-sm text-zinc-400">
                  {hourly}/hour · {daily}/day
                </p>
                <Button asChild className="mt-auto" variant="lime">
                  <Link href={`/book?slot=${slot.id}`}>Book this slot</Link>
                </Button>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
