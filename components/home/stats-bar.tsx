"use client";

import { useEffect, useState } from "react";
import { formatCount } from "@/lib/utils";

export function StatsBar({
  initialOnline,
  initialToday,
}: {
  initialOnline: number;
  initialToday: number;
}) {
  const [online, setOnline] = useState(initialOnline);
  const [today, setToday] = useState(initialToday);

  useEffect(() => {
    const id = window.setInterval(async () => {
      try {
        const res = await fetch("/api/analytics/stats");
        if (!res.ok) return;
        const data = (await res.json()) as { online: number; visitorsToday: number };
        setOnline(data.online);
        setToday(data.visitorsToday);
      } catch {
        // Keep last known real values.
      }
    }, 20_000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="mt-8 flex flex-wrap gap-3 text-sm">
      <span className="rounded-full bg-white px-3 py-1.5 shadow-sm">
        {formatCount(today)} visitors today
      </span>
      <span className="rounded-full bg-white px-3 py-1.5 shadow-sm">
        <span className="mr-1 inline-block h-2 w-2 rounded-full bg-lime-400" />
        {formatCount(online)} {online === 1 ? "person" : "people"} online
      </span>
    </div>
  );
}
