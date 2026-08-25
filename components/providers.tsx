"use client";

import { Toaster } from "sonner";
import { PresenceTracker } from "@/components/presence-tracker";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <>
      <PresenceTracker />
      {children}
      <Toaster richColors position="top-center" />
    </>
  );
}
