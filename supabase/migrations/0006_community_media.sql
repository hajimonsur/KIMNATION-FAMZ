-- Community image and video uploads.
-- Run after the existing community tables and membership policies are installed.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'community-media',
  'community-media',
  true,
  104857600,
  array[
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
    'video/mp4',
    'video/webm',
    'video/quicktime'
  ]
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view community media" on storage.objects;
create policy "Public can view community media"
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'community-media');

drop policy if exists "Active members can upload community media" on storage.objects;
create policy "Active members can upload community media"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'community-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1
    from public.community_members cm
    where cm.user_id = (select auth.uid())
      and cm.status = 'active'
  )
);

drop policy if exists "Members can delete their own community media" on storage.objects;
create policy "Members can delete their own community media"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'community-media'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
