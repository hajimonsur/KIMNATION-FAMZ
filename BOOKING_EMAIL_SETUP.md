# Kimnation booking email setup

## Files in this update

- `components/sections/CrewPage.tsx` — sends the booking form to the API and displays submission status.
- `app/api/booking-enquiries/route.ts` — validates the enquiry, saves it to Supabase, then sends a notification through Resend.
- `.env.example` — documents the required environment variables.

## Environment variables

Add these to your local `.env.local` and to Vercel → Project → Settings → Environment Variables:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
RESEND_API_KEY=your_resend_api_key
RESEND_FROM_EMAIL=Kimnation <onboarding@resend.dev>
```

The Resend testing sender can only deliver to the email address associated with the Resend account. The notification recipient in the API is currently `Llwydkim@gmail.com`. Since that is now the Resend account email, it can be used for testing with `onboarding@resend.dev`. Once a custom domain is purchased and verified, change `RESEND_FROM_EMAIL` to an address on that verified domain.

## Supabase

The existing `booking_enquiries` table and its public insert policy from migrations `0001_initial_schema.sql` and `0002_security_and_media.sql` are reused. No new migration is required for this implementation.

The API saves the enquiry before attempting email delivery. If Resend is unavailable or rejects the email, the enquiry remains saved in Supabase and the form tells the visitor that the team can still access it in Admin Studio.

## Run and deploy

1. Copy the files into the exact paths shown above, preserving the project structure.
2. Ensure the environment variables are set locally and in Vercel.
3. Restart the local Next.js server after changing `.env.local` (`npm run dev`).
4. Deploy to Vercel after setting the production environment variables.
5. Submit a test enquiry and confirm it appears in Admin Studio and an email arrives at `Llwydkim@gmail.com`.

Do not commit `.env.local` or place API keys in client-side code.
