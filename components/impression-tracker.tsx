"use client";

import { useEffect, useRef } from "react";
import { getSessionId, getVisitorId } from "@/lib/visitor";

export function ImpressionTracker({
  promotionId,
  children,
}: {
  promotionId: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const sent = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        const hit = entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.5);
        if (!hit || sent.current) return;
        sent.current = true;
        void fetch("/api/analytics/impression", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            visitorId: getVisitorId(),
            sessionId: getSessionId(),
            promotionId,
            page: "/",
          }),
        });
      },
      { threshold: 0.5 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [promotionId]);

  return <div ref={ref}>{children}</div>;
}
