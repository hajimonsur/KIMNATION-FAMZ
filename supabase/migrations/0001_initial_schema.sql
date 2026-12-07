-- Kimnation Famz starter schema. Review and adapt before production.
-- Enable RLS and add explicit policies before exposing any table to clients.
create extension if not exists pgcrypto;

create type public.chapter_code as enum ('kwasu_malete','lagos');
create type public.member_role as enum ('member','moderator','editor','admin');
create type public.content_status as enum ('draft','pending','published','rejected','archived');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  handle text unique not null,
  chapter public.chapter_code,
  dance_styles text[] not null default '{}',
  bio text,
  avatar_path text,
  role public.member_role not null default 'member',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  media_path text,
  status public.content_status not null default 'pending',
  created_at timestamptz not null default now()
);

create table public.post_likes (
  post_id uuid not null references public.posts(id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, member_id)
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null,
  status public.content_status not null default 'published',
  created_at timestamptz not null default now()
);

create table public.competitions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text unique not null,
  description text,
  competition_type text not null,
  starts_at timestamptz,
  ends_at timestamptz,
  status text not null default 'draft',
  created_at timestamptz not null default now()
);

create table public.nominees (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  member_id uuid not null references public.profiles(id) on delete cascade,
  chapter public.chapter_code,
  unique (competition_id, member_id)
);

create table public.votes (
  id uuid primary key default gen_random_uuid(),
  competition_id uuid not null references public.competitions(id) on delete cascade,
  nominee_id uuid not null references public.nominees(id) on delete cascade,
  voter_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  -- One vote per member per competition. Adjust only if official rules differ.
  unique (competition_id, voter_id)
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  venue text,
  chapter public.chapter_code,
  starts_at timestamptz,
  booking_url text,
  status public.content_status not null default 'draft',
  created_at timestamptz not null default now()
);

create table public.booking_enquiries (
  id uuid primary key default gen_random_uuid(),
  contact_name text not null,
  email text not null,
  phone text,
  event_type text,
  event_date date,
  location text,
  message text,
  status text not null default 'new',
  created_at timestamptz not null default now()
);

-- Editorial records managed through the custom CMS.
create table public.site_pages (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  content jsonb not null default '{}'::jsonb,
  status public.content_status not null default 'draft',
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);

create index posts_status_created_idx on public.posts(status, created_at desc);
create index comments_post_created_idx on public.comments(post_id, created_at desc);
create index votes_competition_idx on public.votes(competition_id);
create index events_starts_at_idx on public.events(starts_at);

-- IMPORTANT: RLS is intentionally not enabled by this starter migration.
-- Before launch, enable RLS on every exposed table and add least-privilege
-- policies. Keep admin writes behind server-side role checks; do not trust UI roles.
