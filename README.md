# Promote Yourself

Time-based promotional slots. Three homepage boards. Book a window, pay with Razorpay, go live automatically, then disappear when the time is up.

This app uses **Next.js + TypeScript + Tailwind** on the frontend and **Supabase** (Postgres, Auth, Storage, Realtime) as the backend. Payments are **Razorpay**.

## Stack

- Next.js 16 (App Router)
- Supabase Auth, Postgres, Storage, Realtime
- Razorpay Checkout + webhook verification
- Vercel Cron for activation / expiry

## Setup

```bash
cd pyp
cp .env.example .env.local
npm install
```

Fill `.env.local` with your Supabase and Razorpay keys.

### Database

In the Supabase SQL editor, run:

1. `supabase/schema.sql`
2. `supabase/storage.sql`

Then Authentication → URL configuration:

- Site URL: `http://localhost:3000`
- Redirect URLs: `http://localhost:3000/auth/callback`

Enable Email and Google providers.

### Admin

Set `ADMIN_EMAILS=you@example.com` or update `profiles.role` to `admin`.

### Payments

Use Razorpay test keys locally. Webhook URL:

`https://your-domain/api/payments/webhook`

Events: `payment.captured`, `order.paid`, `payment.failed`.

### Cron

`GET /api/cron/process-bookings` with `Authorization: Bearer $CRON_SECRET`.

Vercel Cron in `vercel.json` runs **once per day** (`0 0 * * *`). That is required on the Hobby plan, which does not allow `* * * * *`.

Promotions still start and end on time without a minute-level Vercel cron:

- The homepage and availability APIs run `process_booking_lifecycle` on request
- The live stats poll (every ~20s) also reconciles state while visitors are on the site
- A daily Vercel job is a safety net for overnight windows with no traffic

For minute-level processing without Vercel Pro, enable `pg_cron` in Supabase:

```sql
select cron.schedule('process-bookings', '* * * * *', $$ select process_booking_lifecycle(); $$);
```

On Vercel Pro you can change `vercel.json` back to `"schedule": "* * * * *"`.

## Local development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm test
npm run build
```

## Product notes

- Price is calculated on the server. The client amount is never trusted.
- Slot overlaps are blocked in Postgres with an exclusion constraint and a row lock.
- Live homepage cards come from `slot_display`, refreshed when bookings change.
- Visitor counts are real presence heartbeats, not placeholders.
- Impressions fire when a live card is at least 50% visible.
- Clicks go through `/go/[id]` so they are recorded before redirect.

## Security

Never commit `.env.local`. The anon key is public; the service role and Razorpay secret stay server-side.
"# pyp" 
