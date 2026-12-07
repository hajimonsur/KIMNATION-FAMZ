-- Kimnation Phase 2: Row Level Security and CMS media metadata.
-- Apply after 0001_initial_schema.sql. No service-role key is used by the browser.

create table if not exists public.media_assets (
  id uuid primary key default gen_random_uuid(),
  storage_path text not null unique,
  file_name text not null,
  content_type text,
  size_bytes bigint,
  alt_text text,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists media_assets_created_idx
  on public.media_assets(created_at desc);

-- This SECURITY DEFINER helper avoids recursive RLS checks on profiles.
create or replace function public.kimnation_is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('admin', 'editor')
  );
$$;

create or replace function public.kimnation_is_moderator_or_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.role in ('admin', 'editor', 'moderator')
  );
$$;

-- Prevent members from granting themselves elevated roles through profile updates.
create or replace function public.kimnation_guard_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and not public.kimnation_is_staff() then
    raise exception 'Only an administrator or editor can change member roles';
  end if;
  return new;
end;
$$;

drop trigger if exists kimnation_profile_role_guard on public.profiles;
create trigger kimnation_profile_role_guard
before update on public.profiles
for each row execute function public.kimnation_guard_profile_role();

alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.comments enable row level security;
alter table public.competitions enable row level security;
alter table public.nominees enable row level security;
alter table public.votes enable row level security;
alter table public.events enable row level security;
alter table public.booking_enquiries enable row level security;
alter table public.site_pages enable row level security;
alter table public.media_assets enable row level security;

-- Profiles: public-facing member cards contain no email or authentication secrets.
drop policy if exists "Public can view profiles" on public.profiles;
create policy "Public can view profiles" on public.profiles
for select to anon, authenticated using (true);

drop policy if exists "Members can create own profile" on public.profiles;
create policy "Members can create own profile" on public.profiles
for insert to authenticated with check (id = (select auth.uid()) and role = 'member');

drop policy if exists "Members can update own profile" on public.profiles;
create policy "Members can update own profile" on public.profiles
for update to authenticated
using (id = (select auth.uid()) or public.kimnation_is_staff())
with check (id = (select auth.uid()) or public.kimnation_is_staff());

-- Posts: public sees approved/published content; authors can submit pending posts.
drop policy if exists "Public can view published posts" on public.posts;
create policy "Public can view published posts" on public.posts
for select to anon, authenticated
using (status = 'published' or author_id = (select auth.uid()) or public.kimnation_is_moderator_or_staff());

drop policy if exists "Members can submit own posts" on public.posts;
create policy "Members can submit own posts" on public.posts
for insert to authenticated
with check (author_id = (select auth.uid()) and status = 'pending');

drop policy if exists "Authors can edit pending posts" on public.posts;
create policy "Authors can edit pending posts" on public.posts
for update to authenticated
using ((author_id = (select auth.uid()) and status = 'pending') or public.kimnation_is_moderator_or_staff())
with check ((author_id = (select auth.uid()) and status = 'pending') or public.kimnation_is_moderator_or_staff());

drop policy if exists "Authors or moderators can delete posts" on public.posts;
create policy "Authors or moderators can delete posts" on public.posts
for delete to authenticated
using (author_id = (select auth.uid()) or public.kimnation_is_moderator_or_staff());

-- Likes: authenticated members may manage only their own like.
drop policy if exists "Public can view likes" on public.post_likes;
create policy "Public can view likes" on public.post_likes
for select to anon, authenticated using (true);

drop policy if exists "Members can like as themselves" on public.post_likes;
create policy "Members can like as themselves" on public.post_likes
for insert to authenticated
with check (member_id = (select auth.uid()));

drop policy if exists "Members can remove own likes" on public.post_likes;
create policy "Members can remove own likes" on public.post_likes
for delete to authenticated
using (member_id = (select auth.uid()));

-- Comments: only published comments are public; authors submit their own.
drop policy if exists "Public can view published comments" on public.comments;
create policy "Public can view published comments" on public.comments
for select to anon, authenticated
using (status = 'published' or author_id = (select auth.uid()) or public.kimnation_is_moderator_or_staff());

drop policy if exists "Members can create own comments" on public.comments;
create policy "Members can create own comments" on public.comments
for insert to authenticated
with check ((author_id = (select auth.uid()) and status = 'pending') or public.kimnation_is_moderator_or_staff());

drop policy if exists "Authors or moderators can update comments" on public.comments;
create policy "Authors or moderators can update comments" on public.comments
for update to authenticated
using (author_id = (select auth.uid()) or public.kimnation_is_moderator_or_staff())
with check (author_id = (select auth.uid()) or public.kimnation_is_moderator_or_staff());

drop policy if exists "Authors or moderators can delete comments" on public.comments;
create policy "Authors or moderators can delete comments" on public.comments
for delete to authenticated
using (author_id = (select auth.uid()) or public.kimnation_is_moderator_or_staff());

-- Competitions and nominees: public can read published competitions and their nominees.
drop policy if exists "Public can view published competitions" on public.competitions;
create policy "Public can view published competitions" on public.competitions
for select to anon, authenticated
using (status = 'published' or public.kimnation_is_staff());

drop policy if exists "Staff manage competitions" on public.competitions;
create policy "Staff manage competitions" on public.competitions
for all to authenticated
using (public.kimnation_is_staff())
with check (public.kimnation_is_staff());

drop policy if exists "Public can view nominees in published competitions" on public.nominees;
create policy "Public can view nominees in published competitions" on public.nominees
for select to anon, authenticated
using (
  exists (
    select 1 from public.competitions c
    where c.id = nominees.competition_id and c.status = 'published'
  ) or public.kimnation_is_staff()
);

drop policy if exists "Staff manage nominees" on public.nominees;
create policy "Staff manage nominees" on public.nominees
for all to authenticated
using (public.kimnation_is_staff())
with check (public.kimnation_is_staff());

-- Votes: one vote per authenticated member per competition (unique constraint in 0001).
drop policy if exists "Public can view vote totals" on public.votes;
create policy "Public can view vote totals" on public.votes
for select to anon, authenticated using (true);

drop policy if exists "Members can cast own vote" on public.votes;
create policy "Members can cast own vote" on public.votes
for insert to authenticated
with check (
  voter_id = (select auth.uid())
  and exists (
    select 1 from public.competitions c
    where c.id = votes.competition_id
      and c.status = 'published'
      and (c.starts_at is null or c.starts_at <= now())
      and (c.ends_at is null or c.ends_at >= now())
  )
  and exists (
    select 1 from public.nominees n
    where n.id = votes.nominee_id
      and n.competition_id = votes.competition_id
  )
);

-- No client-side vote edits or deletes; corrections are an administrative process.
drop policy if exists "Staff manage votes" on public.votes;
create policy "Staff manage votes" on public.votes
for all to authenticated
using (public.kimnation_is_staff())
with check (public.kimnation_is_staff());

-- Events: public reads published; staff manages all.
drop policy if exists "Public can view published events" on public.events;
create policy "Public can view published events" on public.events
for select to anon, authenticated
using (status = 'published' or public.kimnation_is_staff());

drop policy if exists "Staff manage events" on public.events;
create policy "Staff manage events" on public.events
for all to authenticated
using (public.kimnation_is_staff())
with check (public.kimnation_is_staff());

-- Booking enquiries: public may submit, only staff may read/manage.
drop policy if exists "Anyone can submit booking enquiries" on public.booking_enquiries;
create policy "Anyone can submit booking enquiries" on public.booking_enquiries
for insert to anon, authenticated with check (true);

drop policy if exists "Staff manage booking enquiries" on public.booking_enquiries;
create policy "Staff manage booking enquiries" on public.booking_enquiries
for all to authenticated
using (public.kimnation_is_staff())
with check (public.kimnation_is_staff());

-- Pages: only published pages are visible to visitors; editors/admins manage CMS pages.
drop policy if exists "Public can view published site pages" on public.site_pages;
create policy "Public can view published site pages" on public.site_pages
for select to anon, authenticated
using (status = 'published' or public.kimnation_is_staff());

drop policy if exists "Staff manage site pages" on public.site_pages;
create policy "Staff manage site pages" on public.site_pages
for all to authenticated
using (public.kimnation_is_staff())
with check (public.kimnation_is_staff());

-- Media metadata is private to staff until the CMS upload workflow is implemented.
drop policy if exists "Staff manage media assets" on public.media_assets;
create policy "Staff manage media assets" on public.media_assets
for all to authenticated
using (public.kimnation_is_staff())
with check (public.kimnation_is_staff());

-- Function execution is only needed internally by RLS expressions.
revoke all on function public.kimnation_is_staff() from public;
revoke all on function public.kimnation_is_moderator_or_staff() from public;
grant execute on function public.kimnation_is_staff() to authenticated;
grant execute on function public.kimnation_is_moderator_or_staff() to authenticated;
