-- Run after schema.sql, including on existing installations.
BEGIN;
REVOKE EXECUTE ON FUNCTION public.confirm_booking_paid(uuid,text,text,text,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_booking_paid(uuid,text,text,text,jsonb) TO service_role;
REVOKE EXECUTE ON FUNCTION public.create_booking_intent(uuid,smallint,timestamptz,timestamptz,text,text,text,text,text,text,text,text,text,text,text,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_booking_intent(uuid,smallint,timestamptz,timestamptz,text,text,text,text,text,text,text,text,text,text,text,jsonb) TO service_role;
COMMIT;
