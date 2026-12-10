-- Public community participation through Supabase anonymous sign-in.
-- Visitors can read, HYPE and comment as "Guest"; only active members can publish posts.
-- Enable Authentication > Sign In / Providers > Anonymous Sign-Ins in Supabase first.

grant select on public.community_posts to anon, authenticated;
grant select on public.community_comments to anon, authenticated;
grant insert on public.community_comments to authenticated;
grant select on public.community_likes to anon, authenticated;
grant insert, delete on public.community_likes to authenticated;

drop policy if exists "Public can read published community posts" on public.community_posts;
create policy "Public can read published community posts"
on public.community_posts for select to anon, authenticated
using (status = 'published');

drop policy if exists "Public can read community comments" on public.community_comments;
create policy "Public can read community comments"
on public.community_comments for select to anon, authenticated
using (true);

drop policy if exists "Visitors and members can comment" on public.community_comments;
create policy "Visitors and members can comment"
on public.community_comments for insert to authenticated
with check (
  author_id = (select auth.uid())
  and length(trim(content)) between 1 and 1000
  and (
    author_name = 'Guest'
    or exists (
      select 1
      from public.community_members cm
      where cm.user_id = (select auth.uid())
        and cm.status = 'active'
        and cm.display_name = author_name
    )
  )
  and exists (
    select 1 from public.community_posts p
    where p.id = post_id and p.status = 'published'
  )
);

drop policy if exists "Public can read community likes" on public.community_likes;
create policy "Public can read community likes"
on public.community_likes for select to anon, authenticated
using (true);

drop policy if exists "Visitors and members can HYPE posts" on public.community_likes;
create policy "Visitors and members can HYPE posts"
on public.community_likes for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.community_posts p
    where p.id = post_id and p.status = 'published'
  )
);

drop policy if exists "Visitors and members can remove their HYPE" on public.community_likes;
create policy "Visitors and members can remove their HYPE"
on public.community_likes for delete to authenticated
using (user_id = (select auth.uid()));
