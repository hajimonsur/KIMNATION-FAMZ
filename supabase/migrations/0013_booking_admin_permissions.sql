-- Booking enquiries: server-side submissions and staff-only administration.
-- Row Level Security policies remain responsible for deciding which authenticated
-- staff users can read, update or delete enquiry records.

grant usage on schema public to authenticated, service_role;

-- Admin dashboard reads these tables. Existing RLS policies continue to restrict rows.
grant select on table
  public.profiles,
  public.site_pages,
  public.posts,
  public.competitions,
  public.booking_enquiries
to authenticated;

-- Staff-only policies in 0002_security_and_media.sql protect these operations.
grant update, delete on table public.booking_enquiries to authenticated;

-- The booking API uses the server-only Supabase secret key.
grant insert, select on table public.booking_enquiries to service_role;
