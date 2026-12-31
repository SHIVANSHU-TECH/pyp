"use client";

import { slotIsAvailable } from "@/lib/availability";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CATEGORIES, DEFAULT_TIMEZONE, TIME_STEP_MINUTES } from "@/lib/constants";
import { formatInrFromPaise } from "@/lib/utils";
import { formatDurationLabel, type PriceBreakdown } from "@/lib/pricing";
import { formatInZone, timezoneLabel, zonedDateTime } from "@/lib/timezone";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseBrowserConfigured } from "@/lib/supabase/browser-config";
import type { OccupancyRow } from "@/types/database";
import type { PromotionCategory } from "@/lib/constants";

const STEPS = ["Slot", "When", "Promotion", "Pay"] as const;

function addMinutes(date: Date, minutes: number) {
  return new Date(date.getTime() + minutes * 60_000);
}

function timeOptions() {
  const items: string[] = [];
  for (let m = 0; m < 24 * 60; m += TIME_STEP_MINUTES) {
    const hh = String(Math.floor(m / 60)).padStart(2, "0");
    const mm = String(m % 60).padStart(2, "0");
    items.push(`${hh}:${mm}`);
  }
  return items;
}

export function BookingWizard() {
  const router = useRouter();
  const params = useSearchParams();
  const [step, setStep] = useState(0);
  const [slotId, setSlotId] = useState([1, 2, 3].includes(Number(params.get("slot"))) ? Number(params.get("slot")) : 1);
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("10:00");
  const [days, setDays] = useState(0);
  const [available, setAvailable] = useState<"loading" | "ready" | "error">("loading");
  const [pending, setPending] = useState(false);
  const [endTime, setEndTime] = useState("14:00");
  const [occupancy, setOccupancy] = useState<OccupancyRow[]>([]);
  const [price, setPrice] = useState<PriceBreakdown | null>(null);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<PromotionCategory>("Business");
  const [ctaText, setCtaText] = useState("Visit Website");
  const [destinationUrl, setDestinationUrl] = useState("https://");
  const [advertiserName, setAdvertiserName] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [terms, setTerms] = useState(false);

  const times = useMemo(() => timeOptions(), []);
  const startAt = useMemo(() => {
    if (!date || !startTime) return null;
    return zonedDateTime(new Date(`${date}T00:00:00`), startTime, DEFAULT_TIMEZONE);
  }, [date, startTime]);
  const endAt = useMemo(() => {
    if (!date || !endTime) return null;
    if (days && startAt) return addMinutes(startAt, days * 1440);
    let end = zonedDateTime(new Date(`${date}T00:00:00`), endTime, DEFAULT_TIMEZONE);
    if (startAt && end <= startAt) end = addMinutes(end, 24 * 60);
    return end;
  }, [date, endTime, startAt, days]);

  useEffect(() => {
    if (!isSupabaseBrowserConfigured()) return;
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setEmail((current) => current || data.user?.email || "");
      setName((current) => current || (data.user?.user_metadata?.full_name as string) || "");
    });
  }, []);

  useEffect(() => {
    let current = true;
    setAvailable("loading");
    void fetch(`/api/availability?slotId=${slotId}`, {cache:'no-store'})
      .then(res => { if (!res.ok) throw new Error(); return res.json(); })
      .then(data => {
        if (!Array.isArray(data.occupancy)) throw new Error();
        if (current) { setOccupancy(data.occupancy); setAvailable('ready'); }
      })
      .catch(() => { if (current) setAvailable('error'); });
    return () => { current = false; };
  }, [slotId]);

  useEffect(() => {
    if (!startAt || !endAt) {
      setPrice(null);
      return;
    }
    const url = `/api/pricing?startAt=${encodeURIComponent(startAt.toISOString())}&endAt=${encodeURIComponent(endAt.toISOString())}`;
    let current = true;
    setPrice(null);
    void fetch(url, {cache:'no-store'})
      .then(res => { if (!res.ok) throw new Error(); return res.json(); })
      .then((data) => {
        if (!current) return;
        if (data.totalPaise) setPrice(data);
        else setPrice(null);
      })
      .catch(() => { if (current) setPrice(null); });
    return () => { current = false; };
  }, [startAt, endAt]);

  async function uploadImage(file: File) {
    if (!isSupabaseBrowserConfigured()) {
      toast.error("Storage is not configured.");
      return;
    }
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      toast.error("Log in to upload an image.");
      return;
    }
    const path = `${user.id}/${Date.now()}-${file.name.replace(/[^\w.-]/g, "")}`;
    const { error } = await supabase.storage.from("promotion-images").upload(path, file, {
      upsert: true,
      contentType: file.type,
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    const { data } = supabase.storage.from("promotion-images").getPublicUrl(path);
    setImageUrl(data.publicUrl);
  }

  const open = available === 'ready' && startAt && endAt && slotIsAvailable(
    occupancy.map(o => ({startAt: new Date(o.start_at), endAt: new Date(o.end_at), status:o.status})), startAt, endAt);
  async function pay() {
    if (busy || pending || !open) return;
    if (!startAt || !endAt || !price) return;
    if (!terms) {
      toast.error("Accept the terms to continue.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/bookings/intent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slotId,
          startAt: startAt.toISOString(),
          endAt: endAt.toISOString(),
          timezone: DEFAULT_TIMEZONE,
          promotion: {
            title,
            description,
            category,
            imageUrl,
            ctaText,
            destinationUrl,
            advertiserName,
          },
          contact: { name, email, phone },
          termsAccepted: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create booking");

      if (data.amountPaise !== price.totalPaise || data.currency !== price.currency) {
        throw new Error("Price changed. Review the new total before paying.");
      }
      await new Promise<void>((resolve, reject) => {
        if (typeof window.Razorpay === 'function') { resolve(); return; }
        const script = document.createElement("script");
        script.src = "https://checkout.razorpay.com/v1/checkout.js";
        script.onload = () => resolve();
        script.onerror = () => reject(new Error("Could not load Razorpay"));
        document.body.appendChild(script);
      });

      await new Promise<void>((resolve, reject) => {
        const rzp = new window.Razorpay({
          key: data.keyId,
          amount: data.amountPaise,
          currency: data.currency,
          name: "Promote Yourself",
          description: `Slot ${slotId}`,
          order_id: data.orderId,
          handler: async (response) => {
            setPending(true);
            try {
            const verify = await fetch("/api/payments/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                bookingId: data.bookingId,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            const verified = await verify.json();
            if (!verify.ok) {
              reject(new Error("Payment confirmation pending. Check your dashboard before paying again."));
              return;
            }
            router.push(`/book/success?booking=${data.bookingId}`);
            resolve();
            } catch {
              reject(new Error('Payment confirmation interrupted. Check your dashboard before paying again.'));
            }
          },
          modal: { ondismiss: () => reject(new Error("Payment was cancelled")) },
        });
        rzp.open();
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Payment failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="rounded-[32px] border border-zinc-200 bg-white p-6 md:p-8">
      <div className="mb-8 flex flex-wrap gap-3 text-xs uppercase tracking-[0.18em] text-zinc-500">
        {STEPS.map((label, index) => (
          <span key={label} className={index === step ? "text-zinc-950" : ""}>
            {index + 1} {label}
          </span>
        ))}
      </div>

      {step === 0 ? (
        <div className="grid gap-3 md:grid-cols-3">
          {[1, 2, 3].map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setSlotId(id)}
              className={`rounded-3xl border p-6 text-left ${slotId === id ? "border-zinc-950 bg-zinc-950 text-white" : "border-zinc-200"}`}
            >
              <p className="text-xs uppercase tracking-[0.2em]">Slot {id}</p>
              <p className="mt-3 text-xl font-semibold">Promotion Slot #{id}</p>
            </button>
          ))}
        </div>
      ) : null}

      {step === 1 ? (
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <Label htmlFor="date">Date</Label>
            <Input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <Label>Timezone</Label>
            <p className="mt-3 text-sm text-zinc-600">{timezoneLabel(DEFAULT_TIMEZONE)}</p>
          </div>
          <div>
            <Label htmlFor="start">Start</Label>
            <select
              id="start"
              className="mt-1 h-11 w-full rounded-xl border border-zinc-300 px-3"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
            >
              {times.map((time) => (
                <option key={time}>{time}</option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="duration">Duration</Label>
            <select id="duration" className="mt-1 h-11 w-full rounded-xl border px-3" value={days} onChange={e => setDays(Number(e.target.value))}>
              <option value={0}>Custom end time</option>
              {[1,3,7].map(d => <option key={d} value={d}>{d} {d===1?'day':'days'}</option>)}
            </select>
            {!days && <><Label htmlFor="end">End</Label>
            <select
              id="end"
              className="mt-1 h-11 w-full rounded-xl border border-zinc-300 px-3"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
            >
              {times.map((time) => (
                <option key={time}>{time}</option>
              ))}
            </select></>}
          </div>
          <div className="md:col-span-2 rounded-2xl bg-zinc-50 p-4 text-sm">
            {startAt && endAt ? (
              <p>
                {formatInZone(startAt, "d MMM yyyy, h:mm a")} – {formatInZone(endAt, "d MMM yyyy, h:mm a")}
                {price ? ` · ${formatDurationLabel(price.durationMinutes)} · ${formatInrFromPaise(price.totalPaise)}` : ""}
              </p>
            ) : (
              <p>Choose a future window. Overlaps are rejected on the server.</p>
            )}
            <p role="status">{available === 'error' ? 'Availability unavailable. Reload before booking.' : available === 'loading' ? 'Checking the slot…' : !startAt ? 'Choose your date.' : !open ? 'This time overlaps another booking.' : !price ? 'Choose a valid future time and wait for a price.' : 'Available at last check. Confirmed when you book.'}</p>
            {occupancy.length ? (
              <p className="mt-2 text-zinc-500">{occupancy.length} existing hold(s) on this slot.</p>
            ) : null}
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="grid gap-4">
          <div>
            <Label htmlFor="title">Title</Label>
            <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} />
          </div>
          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label htmlFor="category">Category</Label>
              <select
                id="category"
                className="mt-1 h-11 w-full rounded-xl border border-zinc-300 px-3"
                value={category}
                onChange={(e) => setCategory(e.target.value as PromotionCategory)}
              >
                {CATEGORIES.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </div>
            <div>
              <Label htmlFor="cta">CTA</Label>
              <Input id="cta" value={ctaText} onChange={(e) => setCtaText(e.target.value)} />
            </div>
          </div>
          <div>
            <Label htmlFor="url">Destination URL</Label>
            <Input id="url" value={destinationUrl} onChange={(e) => setDestinationUrl(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="advertiser">Advertiser name</Label>
            <Input id="advertiser" value={advertiserName} onChange={(e) => setAdvertiserName(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="image">Logo / image</Label>
            <Input
              id="image"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void uploadImage(file);
              }}
            />
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <Label htmlFor="name">Name</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="phone">Phone</Label>
              <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} />
            I accept the terms and will not promote prohibited content.
          </label>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="space-y-3 text-sm">
          <p>Slot #{slotId}</p>
          {startAt && endAt ? (
            <p>
              {formatInZone(startAt, "d MMMM yyyy")} · {formatInZone(startAt, "h:mm a")} – {formatInZone(endAt, "d MMM yyyy, h:mm a")}
            </p>
          ) : null}
          {price ? (
            <>
              <p>Duration: {formatDurationLabel(price.durationMinutes)}</p>
              <p>Price: {formatInrFromPaise(price.amountPaise)}</p>
              <p>Tax: {formatInrFromPaise(price.taxPaise)}</p>
              <p className="text-lg font-semibold">Total: {formatInrFromPaise(price.totalPaise)}</p>
            </>
          ) : (
            <p>Choose a valid window to see the price.</p>
          )}
        </div>
      ) : null}

      {pending && <p role="status">Check confirmation in <a className="underline" href="/dashboard">your dashboard</a> before paying again.</p>}
      <div className="mt-8 flex justify-between">
        <Button variant="outline" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0 || busy || pending}>
          Back
        </Button>
        {step < 3 ? (
          <Button disabled={step === 1 && (!open || !price)} onClick={() => setStep((s) => s + 1)}>Continue</Button>
        ) : (
          <Button variant="lime" onClick={() => void pay()} disabled={busy || pending || !price || !open || !terms}>
            {busy ? "Working…" : "Continue to payment"}
          </Button>
        )}
      </div>
    </div>
  );
}
