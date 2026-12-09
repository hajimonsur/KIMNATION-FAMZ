-- Community feed interactions: persistent likes and replies.
-- Apply after the community_members, community_posts, community_likes,
-- and community_comments tables have been created.

alter table public.community_likes enable row level security;
alter table public.community_comments enable row level security;

grant select on public.community_likes to anon, authenticated;
grant insert, delete on public.community_likes to authenticated;
grant select on public.community_comments to anon, authenticated;
grant insert on public.community_comments to authenticated;

drop policy if exists "Public can view likes on published posts" on public.community_likes;
create policy "Public can view likes on published posts"
on public.community_likes
for select to anon, authenticated
using (
  exists (
    select 1
    from public.community_posts p
    where p.id = community_likes.post_id
      and p.status = 'published'
  )
);

drop policy if exists "Active members can like published posts" on public.community_likes;
create policy "Active members can like published posts"
on public.community_likes
for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.community_members m
    where m.user_id = (select auth.uid())
      and m.status = 'active'
  )
  and exists (
    select 1
    from public.community_posts p
    where p.id = community_likes.post_id
      and p.status = 'published'
  )
);

drop policy if exists "Members can remove their own likes" on public.community_likes;
create policy "Members can remove their own likes"
on public.community_likes
for delete to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Public can view comments on published posts" on public.community_comments;
create policy "Public can view comments on published posts"
on public.community_comments
for select to anon, authenticated
using (
  exists (
    select 1
    from public.community_posts p
    where p.id = community_comments.post_id
      and p.status = 'published'
  )
);

drop policy if exists "Active members can reply to published posts" on public.community_comments;
create policy "Active members can reply to published posts"
on public.community_comments
for insert to authenticated
with check (
  author_id = (select auth.uid())
  and exists (
    select 1
    from public.community_members m
    where m.user_id = (select auth.uid())
      and m.status = 'active'
  )
  and exists (
    select 1
    from public.community_posts p
    where p.id = community_comments.post_id
      and p.status = 'published'
  )
);
