import { createAdminClient, isSupabaseConfigured } from "@/lib/supabase/admin";
import { processBookingLifecycle } from "@/lib/lifecycle";
import { SLOT_COUNT } from "@/lib/constants";
import type { Slot, SlotDisplay } from "@/types/database";

export type HomepageSlot = {
  slot: Slot;
  display: SlotDisplay;
};

const FALLBACK_SLOTS: Slot[] = [
  { id: 1, name: "Promotion Slot #1", slug: "slot-1", is_active: true, sort_order: 1 },
  { id: 2, name: "Promotion Slot #2", slug: "slot-2", is_active: true, sort_order: 2 },
  { id: 3, name: "Promotion Slot #3", slug: "slot-3", is_active: true, sort_order: 3 },
];

export async function getHomepageSlots(): Promise<HomepageSlot[]> {
  if (!isSupabaseConfigured()) {
    return FALLBACK_SLOTS.slice(0, SLOT_COUNT).map((slot) => ({
      slot,
      display: {
        slot_id: slot.id,
        is_available: true,
        promotion: null,
        start_at: null,
        end_at: null,
        updated_at: new Date().toISOString(),
      },
    }));
  }

  const admin = createAdminClient();
  await processBookingLifecycle();

  const [{ data: slots, error: slotsError }, { data: displays, error: displayError }] = await Promise.all([
    admin.from("slots").select("*").eq("is_active", true).order("sort_order"),
    admin.from("slot_display").select("*"),
  ]);

  if (slotsError || displayError || !slots || !displays) {
    throw new Error("Slot availability is temporarily unavailable. Please retry.");
  }
  const slotRows = slots as Slot[];
  const displayRows = (displays as SlotDisplay[] | null) ?? [];

  return slotRows.map((slot) => ({
    slot,
    display:
      displayRows.find((d) => d.slot_id === slot.id) ?? {
        slot_id: slot.id,
        is_available: true,
        promotion: null,
        start_at: null,
        end_at: null,
        updated_at: new Date().toISOString(),
      },
  }));
}

export async function getPlatformStats(): Promise<{ online: number; visitorsToday: number }> {
  if (!isSupabaseConfigured()) {
    return { online: 0, visitorsToday: 0 };
  }
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.rpc("get_platform_stats");
    if (error || !data) return { online: 0, visitorsToday: 0 };
    const parsed = data as { online?: number; visitorsToday?: number };
    return {
      online: Number(parsed.online ?? 0),
      visitorsToday: Number(parsed.visitorsToday ?? 0),
    };
  } catch {
    return { online: 0, visitorsToday: 0 };
  }
}
