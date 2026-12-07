
-- Allow the project owner to create the first administrator
-- through the trusted Supabase SQL Editor.

create or replace function public.kimnation_guard_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role
     and (select auth.uid()) is not null
     and not public.kimnation_is_staff() then
    raise exception 'Only an administrator or editor can change member roles';
  end if;

  return new;
end;
$$;
