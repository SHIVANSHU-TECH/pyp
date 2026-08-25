"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { getSessionId, getVisitorId } from "@/lib/visitor";

export function PresenceTracker() {
  const pathname = usePathname();

  useEffect(() => {
    let first = true;
    let timer: number | undefined;

    async function beat() {
      try {
        await fetch("/api/analytics/heartbeat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            visitorId: getVisitorId(),
            sessionId: getSessionId(),
            page: pathname,
            isNewPageView: first,
          }),
        });
        first = false;
      } catch {
        // Presence is best-effort.
      }
    }

    void beat();
    timer = window.setInterval(beat, 20_000);
    return () => {
      if (timer) window.clearInterval(timer);
    };
  }, [pathname]);

  return null;
}
