# Kimnation booking and Admin Studio update

## Included changes

- `components/admin/BookingEnquiriesManager.tsx` — live booking enquiry list, search, status updates, email reply shortcut and deletion.
- `components/admin/AdminOverview.tsx` — live Supabase counts and recent booking/community activity; retains the signed-in administrator greeting.
- `components/admin/AdminShell.tsx` — adds Booking Enquiries to the Admin Studio sidebar.
- `app/admin/[section]/page.tsx` — routes `/admin/booking-enquiries` to the manager.
- `app/api/booking-enquiries/route.ts` — saves with the server-only Supabase secret key and logs detailed Resend failures without exposing provider errors to website visitors.
- `supabase/migrations/0013_booking_admin_permissions.sql` — grants the required database table privileges while leaving existing RLS staff policies in place.

## Apply the database migration

In Supabase → SQL Editor, run the contents of:

`supabase/migrations/0013_booking_admin_permissions.sql`

The migration grants authenticated users the SQL privileges needed by the dashboard and enquiry manager. Existing Row Level Security policies still decide which staff users can view or manage records. The `service_role` receives only the insert/select table privileges used by the public booking API.

## Environment variables

In Vercel → Project → Settings → Environment Variables, confirm these are configured:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_publishable_or_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_secret_key
RESEND_API_KEY=your_resend_api_key
RESEND_FROM_EMAIL=your_resend_verified_sender
```

`SUPABASE_SERVICE_ROLE_KEY` is server-only. Never use a `NEXT_PUBLIC_` prefix for it and never commit it to source control.

`RESEND_FROM_EMAIL` must be a sender Resend allows for the account. The fallback `Kimnation <onboarding@resend.dev>` is Resend's testing sender; it is not a custom Kimnation address. With that testing sender, Resend restricts delivery to the email address associated with the Resend account. Once a domain is purchased and verified in Resend, set this variable to an address on that verified domain.

## Email troubleshooting

A booking is saved before the API attempts to send email. Therefore an email failure does not discard the enquiry.

After a test submission, open Vercel → Logs → Runtime Logs and search for:

- `RESEND_BOOKING_NOTIFICATION_FAILED` — includes Resend's HTTP status and response body.
- `RESEND_BOOKING_NOTIFICATION_REQUEST_FAILED` — a request/network error.
- `RESEND_BOOKING_NOTIFICATION_SENT` — Resend accepted the notification request.
- `RESEND_API_KEY is not configured` — the production environment variable is missing.

A successful Resend API response means Resend accepted the email; it does not independently guarantee inbox delivery.

## Deploy

1. Copy the modified/new files to their matching paths.
2. Run the SQL migration in the existing Supabase project.
3. Confirm the environment variables in Vercel Production.
4. Commit and push the changes; Vercel will deploy from `main`.
5. Test a booking submission, confirm it appears under Admin Studio → Booking Enquiries, update its status, and inspect the Resend runtime log.
