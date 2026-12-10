-- One HYPE per persistent device per community post.
-- The client stores a random UUID in localStorage; the database enforces uniqueness.
-- This does not provide hardware-level identity: clearing site data or changing
-- browser profiles can create a new device ID.

alter table public.community_likes
  add column if not exists device_id uuid;

create unique index if not exists community_likes_one_device_per_post
  on public.community_likes (post_id, device_id)
  where device_id is not null;

-- HYPE writes must go through the function so the device ID cannot be omitted.
revoke insert, delete on public.community_likes from anon, authenticated;
grant select on public.community_likes to anon, authenticated;

create or replace function public.toggle_community_hype(
  p_post_id uuid,
  p_device_id uuid,
  p_action text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  existing_device_like boolean;
  existing_user_like boolean;
begin
  if auth.uid() is null then
    return jsonb_build_object('success', false, 'message', 'A visitor session is required to HYPE a post.');
  end if;

  if p_device_id is null then
    return jsonb_build_object('success', false, 'message', 'This device could not be identified. Please refresh and try again.');
  end if;

  if p_action not in ('add', 'remove') then
    return jsonb_build_object('success', false, 'message', 'Invalid HYPE action.');
  end if;

  if not exists (
    select 1 from public.community_posts p
    where p.id = p_post_id and p.status = 'published'
  ) then
    return jsonb_build_object('success', false, 'message', 'This post is no longer available.');
  end if;

  if p_action = 'remove' then
    delete from public.community_likes
    where post_id = p_post_id
      and (device_id = p_device_id or user_id = auth.uid());
    return jsonb_build_object('success', true, 'liked', false);
  end if;

  select exists (
    select 1 from public.community_likes
    where post_id = p_post_id and device_id = p_device_id
  ) into existing_device_like;

  if existing_device_like then
    return jsonb_build_object('success', false, 'liked', true, 'message', 'This device has already HYPED this post.');
  end if;

  -- Attach a legacy like from this same account to this device instead of
  -- creating a duplicate row when the feature is first enabled.
  select exists (
    select 1 from public.community_likes
    where post_id = p_post_id and user_id = auth.uid()
  ) into existing_user_like;

  if existing_user_like then
    update public.community_likes
    set device_id = p_device_id
    where post_id = p_post_id and user_id = auth.uid();
    return jsonb_build_object('success', true, 'liked', true, 'existing', true);
  end if;

  insert into public.community_likes (post_id, user_id, device_id)
  values (p_post_id, auth.uid(), p_device_id);

  return jsonb_build_object('success', true, 'liked', true);
exception
  when unique_violation then
    return jsonb_build_object('success', false, 'liked', true, 'message', 'This device has already HYPED this post.');
end;
$$;

revoke all on function public.toggle_community_hype(uuid, uuid, text) from public;
grant execute on function public.toggle_community_hype(uuid, uuid, text) to authenticated;
