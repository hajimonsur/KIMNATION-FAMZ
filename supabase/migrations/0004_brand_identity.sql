-- Kimnation CMS: editable public brand identity.
-- Apply after 0001_initial_schema.sql, 0002_security_and_media.sql and 0003_admin_bootstrap.sql.

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;
grant select on public.site_settings to anon, authenticated;
grant insert, update, delete on public.site_settings to authenticated;

drop policy if exists "Public can read brand identity" on public.site_settings;
create policy "Public can read brand identity" on public.site_settings
for select to anon, authenticated
using (key = 'brand_identity');

drop policy if exists "Staff can read all site settings" on public.site_settings;
create policy "Staff can read all site settings" on public.site_settings
for select to authenticated
using (public.kimnation_is_staff());

drop policy if exists "Staff manage site settings" on public.site_settings;
create policy "Staff manage site settings" on public.site_settings
for all to authenticated
using (public.kimnation_is_staff())
with check (public.kimnation_is_staff());

-- The logo must be publicly readable by the website, while uploads and changes
-- remain restricted to authenticated Kimnation admins/editors.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-branding',
  'site-branding',
  true,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view site branding files" on storage.objects;
create policy "Public can view site branding files" on storage.objects
for select to anon, authenticated
using (bucket_id = 'site-branding');

drop policy if exists "Staff can upload site branding files" on storage.objects;
create policy "Staff can upload site branding files" on storage.objects
for insert to authenticated
with check (bucket_id = 'site-branding' and public.kimnation_is_staff());

drop policy if exists "Staff can update site branding files" on storage.objects;
create policy "Staff can update site branding files" on storage.objects
for update to authenticated
using (bucket_id = 'site-branding' and public.kimnation_is_staff())
with check (bucket_id = 'site-branding' and public.kimnation_is_staff());

drop policy if exists "Staff can delete site branding files" on storage.objects;
create policy "Staff can delete site branding files" on storage.objects
for delete to authenticated
using (bucket_id = 'site-branding' and public.kimnation_is_staff());

-- Seed the current bundled logo as the default until an admin uploads a custom one.
insert into public.site_settings (key, value)
values (
  'brand_identity',
  jsonb_build_object(
    'logo_url', '/images/kimnation-logo.png',
    'logo_path', '',
    'alt_text', 'Kimnation Famz — Nation Full of Greatness'
  )
)
on conflict (key) do nothing;
