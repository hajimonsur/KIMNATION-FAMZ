-- Device-aware voting for Face of the Week.
-- Apply this migration in Supabase after the existing crew/Face of the Week tables.
-- Visitors must have Supabase Anonymous Sign-Ins enabled.

create table if not exists public.face_of_week_votes (
  id uuid primary key default gen_random_uuid(),
  voting_week date not null,
  nominee_id uuid not null,
  voter_id uuid not null references auth.users(id) on delete cascade,
  device_id text not null,
  created_at timestamptz not null default now(),
  constraint face_of_week_votes_one_device_per_week unique (voting_week, device_id),
  constraint face_of_week_votes_one_identity_per_week unique (voting_week, voter_id)
);

create index if not exists face_of_week_votes_week_nominee_idx
  on public.face_of_week_votes (voting_week, nominee_id);

alter table public.face_of_week_votes enable row level security;

revoke all on public.face_of_week_votes from anon, authenticated;
grant select on public.face_of_week_votes to authenticated;

drop policy if exists "Voters can view their own Face of the Week vote"
  on public.face_of_week_votes;
create policy "Voters can view their own Face of the Week vote"
on public.face_of_week_votes
for select to authenticated
using (voter_id = (select auth.uid()));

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
begin
  if auth.uid() is null then
    return jsonb_build_object(
      'success', false,
      'message', 'A visitor identity is required before voting.'
    );
  end if;

  if p_device_id is null
     or length(p_device_id) < 20
     or length(p_device_id) > 100 then
    return jsonb_build_object(
      'success', false,
      'message', 'This device could not be verified. Refresh and try again.'
    );
  end if;

  if not exists (
    select 1
    from public.face_of_week_nominees n
    join public.crew_members cm on cm.id = n.member_id
    where n.member_id = p_nominee_id
      and n.is_active = true
      and cm.is_active = true
  ) then
    return jsonb_build_object(
      'success', false,
      'message', 'This dancer is not an active nominee.'
    );
  end if;

  insert into public.face_of_week_votes (
    voting_week,
    nominee_id,
    voter_id,
    device_id
  )
  values (
    current_week,
    p_nominee_id,
    auth.uid(),
    p_device_id
  );

  return jsonb_build_object('success', true);
exception
  when unique_violation then
    return jsonb_build_object(
      'success', false,
      'message', 'A vote has already been recorded from this device this week.'
    );
end;
$$;

create or replace function public.get_my_face_of_week_vote(p_device_id text)
returns table (nominee_id uuid, voting_week date)
language sql
stable
security definer
set search_path = public
as $$
  select v.nominee_id, v.voting_week
  from public.face_of_week_votes v
  where (v.voter_id = auth.uid() or v.device_id = p_device_id)
    and v.voting_week = date_trunc('week', now())::date
  limit 1;
$$;

create or replace function public.get_face_of_week_vote_totals()
returns table (nominee_id uuid, vote_count bigint)
language sql
stable
security definer
set search_path = public
as $$
  select v.nominee_id, count(*)::bigint
  from public.face_of_week_votes v
  where v.voting_week = date_trunc('week', now())::date
  group by v.nominee_id;
$$;

revoke all on function public.cast_face_of_week_vote(uuid, text) from public;
revoke all on function public.get_my_face_of_week_vote(text) from public;
revoke all on function public.get_face_of_week_vote_totals() from public;

grant execute on function public.cast_face_of_week_vote(uuid, text) to authenticated;
grant execute on function public.get_my_face_of_week_vote(text) to authenticated;
grant execute on function public.get_face_of_week_vote_totals() to anon, authenticated;
