-- =============================================================================
-- Promote Yourself — Supabase / PostgreSQL schema
-- Run this in the Supabase SQL editor (or supabase db push) on a new project.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS btree_gist WITH SCHEMA extensions;

-- -----------------------------------------------------------------------------
-- Enums as text + check constraints (easier to evolve than PG enums)
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.platform_settings (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  slot_count smallint NOT NULL DEFAULT 3 CHECK (slot_count BETWEEN 1 AND 12),
  currency text NOT NULL DEFAULT 'INR',
  timezone text NOT NULL DEFAULT 'Asia/Kolkata',
  min_booking_minutes integer NOT NULL DEFAULT 60 CHECK (min_booking_minutes >= 30),
  max_booking_minutes integer NOT NULL DEFAULT 10080 CHECK (max_booking_minutes >= min_booking_minutes),
  tax_bps integer NOT NULL DEFAULT 0 CHECK (tax_bps >= 0 AND tax_bps <= 5000),
  hourly_rate_paise integer NOT NULL DEFAULT 900,
  daily_rate_paise integer NOT NULL DEFAULT 9900,
  three_day_rate_paise integer NOT NULL DEFAULT 24900,
  seven_day_rate_paise integer NOT NULL DEFAULT 49900,
  payment_hold_minutes integer NOT NULL DEFAULT 15,
  presence_ttl_seconds integer NOT NULL DEFAULT 45,
  moderation_required boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.platform_settings (id) VALUES (1)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.slots (
  id smallint PRIMARY KEY,
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  is_active boolean NOT NULL DEFAULT true,
  sort_order smallint NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.slots (id, name, slug, sort_order) VALUES
  (1, 'Promotion Slot #1', 'slot-1', 1),
  (2, 'Promotion Slot #2', 'slot-2', 2),
  (3, 'Promotion Slot #3', 'slot-3', 3)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  email text NOT NULL,
  full_name text NOT NULL DEFAULT '',
  phone text,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS profiles_email_idx ON public.profiles (email);

CREATE TABLE IF NOT EXISTS public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE RESTRICT,
  slot_id smallint NOT NULL REFERENCES public.slots (id),
  status text NOT NULL DEFAULT 'PENDING_PAYMENT'
    CHECK (status IN (
      'DRAFT',
      'PENDING_PAYMENT',
      'PAID',
      'CONFIRMED',
      'ACTIVE',
      'COMPLETED',
      'CANCELLED',
      'EXPIRED',
      'PAYMENT_FAILED'
    )),
  start_at timestamptz NOT NULL,
  end_at timestamptz NOT NULL,
  timezone text NOT NULL DEFAULT 'Asia/Kolkata',
  duration_minutes integer NOT NULL,
  amount_paise integer NOT NULL,
  tax_paise integer NOT NULL DEFAULT 0,
  total_paise integer NOT NULL,
  currency text NOT NULL DEFAULT 'INR',
  razorpay_order_id text UNIQUE,
  payment_expires_at timestamptz,
  contact_name text NOT NULL,
  contact_email text NOT NULL,
  contact_phone text,
  terms_accepted_at timestamptz NOT NULL,
  cancelled_at timestamptz,
  cancel_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT bookings_valid_range CHECK (end_at > start_at)
);

CREATE INDEX IF NOT EXISTS bookings_slot_time_idx ON public.bookings (slot_id, start_at, end_at);
CREATE INDEX IF NOT EXISTS bookings_user_idx ON public.bookings (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS bookings_status_idx ON public.bookings (status);
CREATE INDEX IF NOT EXISTS bookings_status_time_idx ON public.bookings (status, start_at, end_at);

-- Holding statuses cannot overlap on the same slot.
-- PENDING_PAYMENT holds the slot until payment_expires_at; cron releases it.
ALTER TABLE public.bookings
  DROP CONSTRAINT IF EXISTS bookings_no_overlap;

ALTER TABLE public.bookings
  ADD CONSTRAINT bookings_no_overlap
  EXCLUDE USING gist (
    slot_id WITH =,
    tstzrange(start_at, end_at, '[)') WITH &&
  )
  WHERE (status IN ('PENDING_PAYMENT', 'PAID', 'CONFIRMED', 'ACTIVE'));

CREATE TABLE IF NOT EXISTS public.promotions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL UNIQUE REFERENCES public.bookings (id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE RESTRICT,
  slot_id smallint NOT NULL REFERENCES public.slots (id),
  title text NOT NULL CHECK (char_length(title) BETWEEN 2 AND 80),
  description text NOT NULL CHECK (char_length(description) BETWEEN 8 AND 500),
  category text NOT NULL CHECK (category IN (
    'Personal', 'Business', 'Startup', 'Product', 'Service',
    'Creator', 'Content', 'Event', 'Community', 'Other'
  )),
  image_url text,
  cta_text text NOT NULL DEFAULT 'Visit Website'
    CHECK (char_length(cta_text) BETWEEN 2 AND 40),
  destination_url text NOT NULL,
  advertiser_name text,
  social_links jsonb NOT NULL DEFAULT '{}'::jsonb,
  moderation_status text NOT NULL DEFAULT 'approved'
    CHECK (moderation_status IN ('pending', 'approved', 'rejected', 'paused', 'removed')),
  moderation_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS promotions_user_idx ON public.promotions (user_id);
CREATE INDEX IF NOT EXISTS promotions_slot_mod_idx ON public.promotions (slot_id, moderation_status);

CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings (id) ON DELETE RESTRICT,
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE RESTRICT,
  razorpay_order_id text NOT NULL,
  razorpay_payment_id text UNIQUE,
  razorpay_signature text,
  amount_paise integer NOT NULL,
  currency text NOT NULL DEFAULT 'INR',
  status text NOT NULL DEFAULT 'created'
    CHECK (status IN ('created', 'paid', 'failed', 'refunded')),
  raw_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS payments_booking_idx ON public.payments (booking_id);
CREATE UNIQUE INDEX IF NOT EXISTS payments_order_idx ON public.payments (razorpay_order_id);

CREATE TABLE IF NOT EXISTS public.processed_webhooks (
  event_id text PRIMARY KEY,
  event_type text NOT NULL,
  processed_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.visitor_sessions (
  session_id text PRIMARY KEY,
  visitor_id text NOT NULL,
  last_seen_at timestamptz NOT NULL DEFAULT now(),
  current_page text,
  promotion_id uuid REFERENCES public.promotions (id) ON DELETE SET NULL,
  device_category text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS visitor_sessions_last_seen_idx ON public.visitor_sessions (last_seen_at DESC);
CREATE INDEX IF NOT EXISTS visitor_sessions_visitor_idx ON public.visitor_sessions (visitor_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.analytics_events (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  event_type text NOT NULL CHECK (event_type IN (
    'page_view', 'heartbeat', 'impression', 'click'
  )),
  visitor_id text NOT NULL,
  session_id text NOT NULL,
  promotion_id uuid REFERENCES public.promotions (id) ON DELETE SET NULL,
  booking_id uuid REFERENCES public.bookings (id) ON DELETE SET NULL,
  page text,
  referrer text,
  device_category text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS analytics_events_type_time_idx
  ON public.analytics_events (event_type, created_at DESC);
CREATE INDEX IF NOT EXISTS analytics_events_promotion_idx
  ON public.analytics_events (promotion_id, event_type, created_at);
CREATE INDEX IF NOT EXISTS analytics_events_visitor_idx
  ON public.analytics_events (visitor_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  promotion_id uuid NOT NULL REFERENCES public.promotions (id) ON DELETE CASCADE,
  reporter_user_id uuid REFERENCES public.profiles (id) ON DELETE SET NULL,
  reporter_visitor_id text,
  reason text NOT NULL CHECK (reason IN (
    'illegal', 'malware', 'phishing', 'fraud', 'hate',
    'sexual', 'dangerous', 'spam', 'other'
  )),
  details text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewed', 'actioned', 'dismissed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS reports_status_idx ON public.reports (status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.admin_actions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE RESTRICT,
  action text NOT NULL,
  target_type text NOT NULL,
  target_id text NOT NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  type text NOT NULL,
  title text NOT NULL,
  body text NOT NULL,
  read_at timestamptz,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS notifications_user_idx
  ON public.notifications (user_id, created_at DESC);

-- Public occupancy (no PII) for availability calendars
CREATE OR REPLACE VIEW public.slot_occupancy AS
SELECT id, slot_id, start_at, end_at, status
FROM public.bookings
WHERE status IN ('PENDING_PAYMENT', 'PAID', 'CONFIRMED', 'ACTIVE')
  AND (status <> 'PENDING_PAYMENT' OR payment_expires_at > now());

-- Homepage slot payload, refreshed by function + cron
CREATE TABLE IF NOT EXISTS public.slot_display (
  slot_id smallint PRIMARY KEY REFERENCES public.slots (id) ON DELETE CASCADE,
  is_available boolean NOT NULL DEFAULT true,
  promotion jsonb,
  start_at timestamptz,
  end_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.slot_display (slot_id, is_available)
SELECT id, true FROM public.slots
ON CONFLICT (slot_id) DO NOTHING;

-- -----------------------------------------------------------------------------
-- Helpers
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_updated ON public.profiles;
CREATE TRIGGER trg_profiles_updated
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_bookings_updated ON public.bookings;
CREATE TRIGGER trg_bookings_updated
  BEFORE UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_promotions_updated ON public.promotions;
CREATE TRIGGER trg_promotions_updated
  BEFORE UPDATE ON public.promotions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''),
    'user'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- -----------------------------------------------------------------------------
-- Pricing (must stay in lockstep with lib/pricing.ts)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.calculate_price_paise(
  p_start timestamptz,
  p_end timestamptz
)
RETURNS integer
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
  hours numeric;
  billed_hours integer;
  price integer;
  cfg public.platform_settings%ROWTYPE;
BEGIN
  hours := EXTRACT(EPOCH FROM (p_end - p_start)) / 3600.0;
  IF hours <= 0 THEN
    RAISE EXCEPTION 'INVALID_DURATION';
  END IF;

  billed_hours := CEILING(hours - 0.0000001)::integer;
  IF billed_hours < 1 THEN
    billed_hours := 1;
  END IF;

  SELECT * INTO cfg FROM public.platform_settings WHERE id = 1;

  price := billed_hours * cfg.hourly_rate_paise;

  IF hours >= 24 THEN
    price := LEAST(price, CEILING(hours / 24.0)::integer * cfg.daily_rate_paise);
  END IF;
  IF hours >= 72 THEN
    price := LEAST(price, CEILING(hours / 72.0)::integer * cfg.three_day_rate_paise);
  END IF;
  IF hours >= 168 THEN
    price := LEAST(price, CEILING(hours / 168.0)::integer * cfg.seven_day_rate_paise);
  END IF;

  RETURN price;
END;
$$;

-- -----------------------------------------------------------------------------
-- Slot display refresh
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.refresh_slot_display(p_slot_id smallint)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  rec record;
BEGIN
  SELECT
    p.id,
    p.title,
    p.description,
    p.image_url,
    p.cta_text,
    p.destination_url,
    p.category,
    p.advertiser_name,
    p.social_links,
    b.start_at,
    b.end_at,
    b.id AS booking_id
  INTO rec
  FROM public.bookings b
  JOIN public.promotions p ON p.booking_id = b.id
  WHERE b.slot_id = p_slot_id
    AND b.status IN ('PAID', 'CONFIRMED', 'ACTIVE')
    AND b.start_at <= now()
    AND b.end_at > now()
    AND p.moderation_status = 'approved'
  ORDER BY b.start_at
  LIMIT 1;

  IF rec.id IS NULL THEN
    INSERT INTO public.slot_display (slot_id, is_available, promotion, start_at, end_at, updated_at)
    VALUES (p_slot_id, true, NULL, NULL, NULL, now())
    ON CONFLICT (slot_id) DO UPDATE SET
      is_available = true,
      promotion = NULL,
      start_at = NULL,
      end_at = NULL,
      updated_at = now();
  ELSE
    INSERT INTO public.slot_display (slot_id, is_available, promotion, start_at, end_at, updated_at)
    VALUES (
      p_slot_id,
      false,
      jsonb_build_object(
        'id', rec.id,
        'bookingId', rec.booking_id,
        'title', rec.title,
        'description', rec.description,
        'imageUrl', rec.image_url,
        'ctaText', rec.cta_text,
        'destinationUrl', rec.destination_url,
        'category', rec.category,
        'advertiserName', rec.advertiser_name,
        'socialLinks', rec.social_links
      ),
      rec.start_at,
      rec.end_at,
      now()
    )
    ON CONFLICT (slot_id) DO UPDATE SET
      is_available = false,
      promotion = EXCLUDED.promotion,
      start_at = EXCLUDED.start_at,
      end_at = EXCLUDED.end_at,
      updated_at = now();
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.refresh_all_slot_displays()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  s public.slots%ROWTYPE;
BEGIN
  FOR s IN SELECT * FROM public.slots LOOP
    PERFORM public.refresh_slot_display(s.id);
  END LOOP;
END;
$$;

-- -----------------------------------------------------------------------------
-- Lifecycle: activate / complete / expire pending payments
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.process_booking_lifecycle()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  activated integer := 0;
  completed integer := 0;
  expired_pending integer := 0;
  r record;
BEGIN
  UPDATE public.bookings
  SET status = 'EXPIRED',
      updated_at = now()
  WHERE status = 'PENDING_PAYMENT'
    AND payment_expires_at IS NOT NULL
    AND payment_expires_at < now();
  GET DIAGNOSTICS expired_pending = ROW_COUNT;

  -- Also mark related payments failed
  UPDATE public.payments p
  SET status = 'failed', updated_at = now()
  WHERE p.status = 'created'
    AND EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = p.booking_id AND b.status IN ('EXPIRED', 'PAYMENT_FAILED')
    );

  FOR r IN
    SELECT id, slot_id, user_id
    FROM public.bookings
    WHERE status IN ('PAID', 'CONFIRMED')
      AND start_at <= now()
      AND end_at > now()
  LOOP
    UPDATE public.bookings SET status = 'ACTIVE', updated_at = now() WHERE id = r.id;
    INSERT INTO public.notifications (user_id, type, title, body, metadata)
    VALUES (
      r.user_id,
      'promotion_live',
      'Your promotion is live',
      'Your promotion is now showing on the homepage.',
      jsonb_build_object('bookingId', r.id, 'slotId', r.slot_id)
    );
    activated := activated + 1;
  END LOOP;

  FOR r IN
    SELECT id, slot_id, user_id
    FROM public.bookings
    WHERE status IN ('PAID', 'CONFIRMED', 'ACTIVE')
      AND end_at <= now()
  LOOP
    UPDATE public.bookings SET status = 'COMPLETED', updated_at = now() WHERE id = r.id;
    INSERT INTO public.notifications (user_id, type, title, body, metadata)
    VALUES (
      r.user_id,
      'promotion_ended',
      'Your promotion has ended',
      'Your booked time window is over. View analytics in your dashboard.',
      jsonb_build_object('bookingId', r.id, 'slotId', r.slot_id)
    );
    completed := completed + 1;
  END LOOP;

  PERFORM public.refresh_all_slot_displays();

  RETURN jsonb_build_object(
    'activated', activated,
    'completed', completed,
    'expiredPending', expired_pending,
    'ranAt', now()
  );
END;
$$;

-- -----------------------------------------------------------------------------
-- Booking intent (row lock + overlap check + insert)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.create_booking_intent(
  p_user_id uuid,
  p_slot_id smallint,
  p_start timestamptz,
  p_end timestamptz,
  p_timezone text,
  p_contact_name text,
  p_contact_email text,
  p_contact_phone text,
  p_title text,
  p_description text,
  p_category text,
  p_image_url text,
  p_cta_text text,
  p_destination_url text,
  p_advertiser_name text,
  p_social_links jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  cfg public.platform_settings%ROWTYPE;
  duration_min integer;
  amount integer;
  tax integer;
  total integer;
  booking_id uuid;
  promotion_id uuid;
  hold_until timestamptz;
  mod_status text;
BEGIN
  IF p_end <= p_start THEN
    RAISE EXCEPTION 'INVALID_RANGE';
  END IF;
  IF p_start < now() - interval '60 seconds' THEN
    RAISE EXCEPTION 'START_IN_PAST';
  END IF;

  SELECT * INTO cfg FROM public.platform_settings WHERE id = 1;

  duration_min := CEILING(EXTRACT(EPOCH FROM (p_end - p_start)) / 60.0)::integer;
  IF duration_min < cfg.min_booking_minutes THEN
    RAISE EXCEPTION 'DURATION_TOO_SHORT';
  END IF;
  IF duration_min > cfg.max_booking_minutes THEN
    RAISE EXCEPTION 'DURATION_TOO_LONG';
  END IF;

  -- Serialize bookings on this slot
  PERFORM 1 FROM public.slots WHERE id = p_slot_id AND is_active = true FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'SLOT_NOT_FOUND';
  END IF;

  -- Release expired holds on this slot first
  UPDATE public.bookings
  SET status = 'EXPIRED', updated_at = now()
  WHERE slot_id = p_slot_id
    AND status = 'PENDING_PAYMENT'
    AND payment_expires_at < now();

  IF EXISTS (
    SELECT 1 FROM public.bookings b
    WHERE b.slot_id = p_slot_id
      AND b.status IN ('PENDING_PAYMENT', 'PAID', 'CONFIRMED', 'ACTIVE')
      AND b.start_at < p_end
      AND b.end_at > p_start
  ) THEN
    RAISE EXCEPTION 'SLOT_UNAVAILABLE';
  END IF;

  amount := public.calculate_price_paise(p_start, p_end);
  tax := FLOOR(amount * cfg.tax_bps / 10000.0)::integer;
  total := amount + tax;
  hold_until := now() + make_interval(mins => cfg.payment_hold_minutes);
  mod_status := CASE WHEN cfg.moderation_required THEN 'pending' ELSE 'approved' END;

  INSERT INTO public.bookings (
    user_id, slot_id, status, start_at, end_at, timezone,
    duration_minutes, amount_paise, tax_paise, total_paise, currency,
    payment_expires_at, contact_name, contact_email, contact_phone,
    terms_accepted_at
  ) VALUES (
    p_user_id, p_slot_id, 'PENDING_PAYMENT', p_start, p_end, p_timezone,
    duration_min, amount, tax, total, cfg.currency,
    hold_until, p_contact_name, p_contact_email, p_contact_phone,
    now()
  )
  RETURNING id INTO booking_id;

  INSERT INTO public.promotions (
    booking_id, user_id, slot_id, title, description, category,
    image_url, cta_text, destination_url, advertiser_name, social_links,
    moderation_status
  ) VALUES (
    booking_id, p_user_id, p_slot_id, p_title, p_description, p_category,
    p_image_url, COALESCE(p_cta_text, 'Visit Website'), p_destination_url,
    p_advertiser_name, COALESCE(p_social_links, '{}'::jsonb),
    mod_status
  )
  RETURNING id INTO promotion_id;

  RETURN jsonb_build_object(
    'bookingId', booking_id,
    'promotionId', promotion_id,
    'amountPaise', amount,
    'taxPaise', tax,
    'totalPaise', total,
    'currency', cfg.currency,
    'paymentExpiresAt', hold_until
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.confirm_booking_paid(
  p_booking_id uuid,
  p_order_id text,
  p_payment_id text,
  p_signature text,
  p_payload jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  b public.bookings%ROWTYPE;
  already boolean := false;
BEGIN
  SELECT * INTO b FROM public.bookings WHERE id = p_booking_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'BOOKING_NOT_FOUND';
  END IF;

  IF b.status IN ('PAID', 'CONFIRMED', 'ACTIVE', 'COMPLETED') THEN
    already := true;
  ELSIF b.status IN ('CANCELLED', 'EXPIRED', 'PAYMENT_FAILED') THEN
    RAISE EXCEPTION 'BOOKING_NOT_PAYABLE';
  ELSE
    -- Re-check overlap excluding this booking (race with another paid booking)
    UPDATE public.bookings
    SET status = 'EXPIRED'
    WHERE slot_id = b.slot_id
      AND id <> b.id
      AND status = 'PENDING_PAYMENT'
      AND payment_expires_at < now();

    IF EXISTS (
      SELECT 1 FROM public.bookings o
      WHERE o.slot_id = b.slot_id
        AND o.id <> b.id
        AND o.status IN ('PAID', 'CONFIRMED', 'ACTIVE')
        AND o.start_at < b.end_at
        AND o.end_at > b.start_at
    ) THEN
      UPDATE public.bookings SET status = 'PAYMENT_FAILED', updated_at = now() WHERE id = b.id;
      RAISE EXCEPTION 'SLOT_UNAVAILABLE';
    END IF;

    UPDATE public.bookings
    SET status = CASE WHEN start_at <= now() AND end_at > now() THEN 'ACTIVE' ELSE 'CONFIRMED' END,
        razorpay_order_id = COALESCE(razorpay_order_id, p_order_id),
        updated_at = now()
    WHERE id = p_booking_id;

    INSERT INTO public.notifications (user_id, type, title, body, metadata)
    VALUES (
      b.user_id,
      'booking_confirmed',
      'Booking confirmed',
      'Payment received. Your promotion is scheduled.',
      jsonb_build_object('bookingId', b.id)
    );
  END IF;

  INSERT INTO public.payments (
    booking_id, user_id, razorpay_order_id, razorpay_payment_id,
    razorpay_signature, amount_paise, currency, status, raw_payload
  )
  VALUES (
    p_booking_id, b.user_id, p_order_id, p_payment_id, p_signature,
    b.total_paise, b.currency, 'paid', COALESCE(p_payload, '{}'::jsonb)
  )
  ON CONFLICT (razorpay_order_id) DO UPDATE SET
    razorpay_payment_id = COALESCE(EXCLUDED.razorpay_payment_id, public.payments.razorpay_payment_id),
    razorpay_signature = COALESCE(EXCLUDED.razorpay_signature, public.payments.razorpay_signature),
    status = 'paid',
    raw_payload = public.payments.raw_payload || EXCLUDED.raw_payload,
    updated_at = now();

  -- Unique payment id conflict is success (idempotent)
  PERFORM public.refresh_slot_display(b.slot_id);

  RETURN jsonb_build_object(
    'bookingId', p_booking_id,
    'status', (SELECT status FROM public.bookings WHERE id = p_booking_id),
    'idempotent', already
  );
END;
$$;

-- -----------------------------------------------------------------------------
-- Analytics RPCs
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.heartbeat_visitor(
  p_session_id text,
  p_visitor_id text,
  p_page text,
  p_promotion_id uuid,
  p_device_category text,
  p_is_new_page_view boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  cfg public.platform_settings%ROWTYPE;
  online_count integer;
  today_count integer;
BEGIN
  SELECT * INTO cfg FROM public.platform_settings WHERE id = 1;

  INSERT INTO public.visitor_sessions (
    session_id, visitor_id, last_seen_at, current_page, promotion_id, device_category
  ) VALUES (
    p_session_id, p_visitor_id, now(), p_page, p_promotion_id, p_device_category
  )
  ON CONFLICT (session_id) DO UPDATE SET
    last_seen_at = now(),
    current_page = EXCLUDED.current_page,
    promotion_id = EXCLUDED.promotion_id,
    device_category = COALESCE(EXCLUDED.device_category, public.visitor_sessions.device_category);

  IF p_is_new_page_view THEN
    INSERT INTO public.analytics_events (
      event_type, visitor_id, session_id, promotion_id, page, device_category
    ) VALUES (
      'page_view', p_visitor_id, p_session_id, p_promotion_id, p_page, p_device_category
    );
  END IF;

  SELECT COUNT(*) INTO online_count
  FROM public.visitor_sessions
  WHERE last_seen_at > now() - make_interval(secs => cfg.presence_ttl_seconds);

  SELECT COUNT(DISTINCT visitor_id) INTO today_count
  FROM public.analytics_events
  WHERE event_type = 'page_view'
    AND (created_at AT TIME ZONE cfg.timezone)::date
      = (now() AT TIME ZONE cfg.timezone)::date;

  RETURN jsonb_build_object(
    'online', online_count,
    'visitorsToday', today_count
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.record_impression(
  p_visitor_id text,
  p_session_id text,
  p_promotion_id uuid,
  p_page text,
  p_device_category text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.analytics_events
    WHERE event_type = 'impression'
      AND promotion_id = p_promotion_id
      AND visitor_id = p_visitor_id
      AND created_at > now() - interval '30 minutes'
  ) THEN
    RETURN false;
  END IF;

  INSERT INTO public.analytics_events (
    event_type, visitor_id, session_id, promotion_id, booking_id, page, device_category
  )
  SELECT
    'impression', p_visitor_id, p_session_id, p_promotion_id, pr.booking_id, p_page, p_device_category
  FROM public.promotions pr
  WHERE pr.id = p_promotion_id;

  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION public.record_click(
  p_visitor_id text,
  p_session_id text,
  p_promotion_id uuid,
  p_referrer text,
  p_device_category text
)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  dest text;
BEGIN
  SELECT destination_url INTO dest
  FROM public.promotions
  WHERE id = p_promotion_id
    AND moderation_status = 'approved';

  IF dest IS NULL THEN
    RAISE EXCEPTION 'PROMOTION_NOT_FOUND';
  END IF;

  INSERT INTO public.analytics_events (
    event_type, visitor_id, session_id, promotion_id, booking_id, page, referrer, device_category
  )
  SELECT
    'click', p_visitor_id, p_session_id, p_promotion_id, pr.booking_id, 'cta', p_referrer, p_device_category
  FROM public.promotions pr
  WHERE pr.id = p_promotion_id;

  RETURN dest;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_platform_stats()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  cfg public.platform_settings%ROWTYPE;
  online_count integer;
  today_count integer;
BEGIN
  SELECT * INTO cfg FROM public.platform_settings WHERE id = 1;

  SELECT COUNT(*) INTO online_count
  FROM public.visitor_sessions
  WHERE last_seen_at > now() - make_interval(secs => cfg.presence_ttl_seconds);

  SELECT COUNT(DISTINCT visitor_id) INTO today_count
  FROM public.analytics_events
  WHERE event_type = 'page_view'
    AND (created_at AT TIME ZONE cfg.timezone)::date
      = (now() AT TIME ZONE cfg.timezone)::date;

  RETURN jsonb_build_object(
    'online', online_count,
    'visitorsToday', today_count
  );
END;
$$;

-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------

ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promotions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.processed_webhooks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.visitor_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.slot_display ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

DROP POLICY IF EXISTS "settings_read" ON public.platform_settings;
CREATE POLICY "settings_read" ON public.platform_settings
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "slots_read" ON public.slots;
CREATE POLICY "slots_read" ON public.slots
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "slot_display_read" ON public.slot_display;
CREATE POLICY "slot_display_read" ON public.slot_display
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "occupancy_read" ON public.bookings;
-- occupancy is a view; grant select below.

DROP POLICY IF EXISTS "profiles_self_read" ON public.profiles;
CREATE POLICY "profiles_self_read" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "profiles_self_update" ON public.profiles;
CREATE POLICY "profiles_self_update" ON public.profiles
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id AND role = (SELECT role FROM public.profiles WHERE id = auth.uid()));

DROP POLICY IF EXISTS "bookings_self_read" ON public.bookings;
CREATE POLICY "bookings_self_read" ON public.bookings
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "promotions_self_read" ON public.promotions;
CREATE POLICY "promotions_self_read" ON public.promotions
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin() OR moderation_status = 'approved');

DROP POLICY IF EXISTS "promotions_self_update" ON public.promotions;
CREATE POLICY "promotions_self_update" ON public.promotions
  FOR UPDATE USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "payments_self_read" ON public.payments;
CREATE POLICY "payments_self_read" ON public.payments
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "notifications_self" ON public.notifications;
CREATE POLICY "notifications_self" ON public.notifications
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "notifications_self_update" ON public.notifications;
CREATE POLICY "notifications_self_update" ON public.notifications
  FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "reports_insert" ON public.reports;
CREATE POLICY "reports_insert" ON public.reports
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "reports_admin" ON public.reports;
CREATE POLICY "reports_admin" ON public.reports
  FOR SELECT USING (public.is_admin());

-- Views
GRANT SELECT ON public.slot_occupancy TO anon, authenticated;
GRANT SELECT ON public.slot_display TO anon, authenticated;
GRANT SELECT ON public.slots TO anon, authenticated;
GRANT SELECT ON public.platform_settings TO anon, authenticated;

GRANT EXECUTE ON FUNCTION public.get_platform_stats() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.heartbeat_visitor(text, text, text, uuid, text, boolean) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_impression(text, text, uuid, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_click(text, text, uuid, text, text) TO anon, authenticated;

-- Realtime
ALTER TABLE public.slot_display REPLICA IDENTITY FULL;
ALTER TABLE public.notifications REPLICA IDENTITY FULL;

DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.slot_display;
  EXCEPTION WHEN duplicate_object THEN
    NULL;
  END;
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
  EXCEPTION WHEN duplicate_object THEN
    NULL;
  END;
END $$;

SELECT public.refresh_all_slot_displays();
