-- Permanent weekly Face of the Week results archive.
-- Apply after 0010_dynamic_face_of_week.sql.

create table if not exists public.face_of_week_history (
  id uuid primary key default gen_random_uuid(),
  week_start date not null unique,
  winner_member_id uuid references public.crew_members(id) on delete set null,
  winner_name text not null,
  winner_image_url text not null,
  winner_chapter text,
  winner_role text,
  week_label text not null,
  total_votes bigint not null default 0,
  nominee_results jsonb not null default '[]'::jsonb,
  archived_by uuid references auth.users(id) on delete set null,
  archived_at timestamptz not null default now()
);

create index if not exists face_of_week_history_week_idx
  on public.face_of_week_history (week_start desc);

alter table public.face_of_week_history enable row level security;

drop policy if exists "Public can view Face of the Week history"
  on public.face_of_week_history;
create policy "Public can view Face of the Week history"
on public.face_of_week_history
for select to anon, authenticated
using (true);

revoke insert, update, delete on public.face_of_week_history from anon, authenticated;
grant select on public.face_of_week_history to anon, authenticated;

create or replace function public.archive_face_of_week(p_winner_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  current_week date := date_trunc('week', now())::date;
  settings_row public.face_of_week_settings%rowtype;
  winner_row public.crew_members%rowtype;
  archived_id uuid;
  total_count bigint;
  results_snapshot jsonb;
  label_text text;
begin
  if auth.uid() is null or not public.kimnation_is_staff() then
    return jsonb_build_object('success', false, 'message', 'Only an administrator or editor can archive a completed week.');
  end if;

  select * into settings_row
  from public.face_of_week_settings
  where id = 1
  for update;

  if not found then
    return jsonb_build_object('success', false, 'message', 'Face of the Week settings were not found.');
  end if;

  if settings_row.is_voting_open
     and (settings_row.voting_ends_at is null or settings_row.voting_ends_at > now()) then
    return jsonb_build_object('success', false, 'message', 'Close voting or wait until the scheduled closing time before archiving this week.');
  end if;

  select cm.* into winner_row
  from public.crew_members cm
  join public.face_of_week_nominees n on n.member_id = cm.id
  where cm.id = p_winner_id
    and cm.is_active = true
    and n.is_active = true;

  if not found then
    return jsonb_build_object('success', false, 'message', 'The selected winner must be an active nominee.');
  end if;

  if exists (select 1 from public.face_of_week_history h where h.week_start = current_week) then
    return jsonb_build_object('success', false, 'message', 'This week has already been archived.');
  end if;

  select
    coalesce(sum(vote_count), 0),
    coalesce(jsonb_agg(
      jsonb_build_object(
        'member_id', cm.id,
        'name', cm.name,
        'image_url', cm.image_url,
        'chapter', cm.chapter,
        'role', cm.role,
        'vote_count', coalesce(vt.vote_count, 0)
      ) order by n.display_order
    ), '[]'::jsonb)
  into total_count, results_snapshot
  from public.face_of_week_nominees n
  join public.crew_members cm on cm.id = n.member_id
  left join (
    select nominee_id, count(*)::bigint as vote_count
    from public.face_of_week_votes
    where voting_week = current_week
    group by nominee_id
  ) vt on vt.nominee_id = cm.id
  where n.is_active = true and cm.is_active = true;

  label_text := 'WEEK OF ' || upper(to_char(current_week, 'DD Mon YYYY')) || ' WINNER';

  insert into public.face_of_week_history (
    week_start, winner_member_id, winner_name, winner_image_url,
    winner_chapter, winner_role, week_label, total_votes,
    nominee_results, archived_by
  ) values (
    current_week, winner_row.id, winner_row.name, winner_row.image_url,
    winner_row.chapter, winner_row.role, label_text, total_count,
    results_snapshot, auth.uid()
  ) returning id into archived_id;

  update public.face_of_week_settings
  set featured_member_id = winner_row.id,
      week_label = label_text,
      winner_badge = '🏆 ' || label_text,
      is_voting_open = false,
      updated_at = now()
  where id = 1;

  return jsonb_build_object(
    'success', true,
    'history_id', archived_id,
    'week_start', current_week,
    'winner_name', winner_row.name,
    'total_votes', total_count
  );
exception
  when unique_violation then
    return jsonb_build_object('success', false, 'message', 'This week has already been archived.');
end;
$$;

revoke all on function public.archive_face_of_week(uuid) from public;
grant execute on function public.archive_face_of_week(uuid) to authenticated;
