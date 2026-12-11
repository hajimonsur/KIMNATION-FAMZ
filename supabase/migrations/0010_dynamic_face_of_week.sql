-- Make Face of the Week content and voting schedule manageable from Admin Studio.
-- Apply after 0008_device_based_face_voting.sql.

alter table public.face_of_week_settings
  add column if not exists voting_eyebrow text not null default 'VOTE NEXT WEEK''S FACE',
  add column if not exists voting_heading text not null default 'Who owns the spotlight?',
  add column if not exists voting_open_message text not null default 'Cast your vote for this week''s Face of the Week.',
  add column if not exists voting_closed_message text not null default 'Voting is currently closed. Check back for the next round.',
  add column if not exists is_voting_open boolean not null default true,
  add column if not exists voting_starts_at timestamptz,
  add column if not exists voting_ends_at timestamptz;

-- Enforce the admin-configured voting window inside the database as well as the UI.
create or replace function public.cast_face_of_week_vote(
  p_nominee_id uuid,
  p_device_id text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  current_week date := date_trunc('week', now())::date;
  voting_settings public.face_of_week_settings%rowtype;
begin
  if auth.uid() is null then
    return jsonb_build_object('success', false, 'message', 'A visitor identity is required before voting.');
  end if;

  if p_device_id is null or length(p_device_id) < 20 or length(p_device_id) > 100 then
    return jsonb_build_object('success', false, 'message', 'This device could not be verified. Refresh and try again.');
  end if;

  select * into voting_settings
  from public.face_of_week_settings
  where id = 1;

  if not found or not voting_settings.is_voting_open then
    return jsonb_build_object('success', false, 'message', 'Voting is currently closed.');
  end if;

  if voting_settings.voting_starts_at is not null and now() < voting_settings.voting_starts_at then
    return jsonb_build_object('success', false, 'message', 'Voting has not opened yet.');
  end if;

  if voting_settings.voting_ends_at is not null and now() >= voting_settings.voting_ends_at then
    return jsonb_build_object('success', false, 'message', 'The voting period has ended.');
  end if;

  if not exists (
    select 1
    from public.face_of_week_nominees n
    join public.crew_members cm on cm.id = n.member_id
    where n.member_id = p_nominee_id
      and n.is_active = true
      and cm.is_active = true
  ) then
    return jsonb_build_object('success', false, 'message', 'This dancer is not an active nominee.');
  end if;

  insert into public.face_of_week_votes (voting_week, nominee_id, voter_id, device_id)
  values (current_week, p_nominee_id, auth.uid(), p_device_id);

  return jsonb_build_object('success', true);
exception
  when unique_violation then
    return jsonb_build_object('success', false, 'message', 'A vote has already been recorded from this device this week.');
end;
$$;

revoke all on function public.cast_face_of_week_vote(uuid, text) from public;
grant execute on function public.cast_face_of_week_vote(uuid, text) to authenticated;
