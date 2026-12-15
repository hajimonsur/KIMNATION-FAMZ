-- Remove placeholder Face of the Week vote copy and seeded display count.
-- Actual public vote totals continue to come from get_face_of_week_vote_totals().

update public.face_of_week_settings
set vote_label = 'VOTES RECEIVED',
    vote_count = 0,
    updated_at = now()
where id = 1
  and (
    coalesce(vote_label, '') ilike '%demo%'
    or vote_count <> 0
  );

-- Ensure future records use a neutral label and never seed a demonstration count.
alter table public.face_of_week_settings
  alter column vote_label set default 'VOTES RECEIVED',
  alter column vote_count set default 0;
