# Paid placement release

Apply supabase/pilot-permissions.sql after schema.sql to a staging database first. Verify only service_role can execute booking creation and payment confirmation. Confirm the Supabase project, configured rates, moderation rules and scheduled lifecycle refresh. Set Razorpay test credentials and the webhook secret. Point payment.captured, order.paid and payment.failed events at /api/payments/webhook.

Test a future 1-hour, 1-day, 3-day and 7-day booking. Check conflicting slots, checkout cancellation, a failed attempt followed by success, webhook replay, and a lost browser response. Confirm each captured payment matches one order, one amount, one currency and one booking. Verify the dashboard shows the paid slot and it disappears at expiry. Reconcile unresolved payments manually before allowing another charge. Only switch to live credentials after these checks.

Use email for campaign estimates. Collect placement payments through Razorpay only. Record actual paid hours and net collections after refunds, fees and operating costs. Do not promise clicks or sales.
