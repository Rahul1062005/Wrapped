-- Wrapped — Supabase / PostgreSQL Schema
-- Run this SQL in your Supabase project's SQL Editor to enable cloud storage.
-- Server routes connect using SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY.

create table if not exists public.wrapped_users (
  id uuid primary key,
  display_name text not null,
  identifier text not null unique,
  identifier_type text not null check (identifier_type in ('email', 'phone')),
  password_hash text not null,
  years integer[] not null default array[extract(year from now())::integer],
  active_year integer not null default extract(year from now())::integer,
  preferences jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists public.wrapped_items (
  id uuid primary key,
  user_id uuid not null references public.wrapped_users(id) on delete cascade,
  year integer not null,
  category text not null check (category in ('movies', 'series', 'kdramas', 'anime', 'games')),
  section text not null,
  external_id text not null,
  source text not null,
  title text not null,
  release_year text not null,
  language text,
  subgenre text,
  creator text,
  genres text[] not null default '{}',
  synopsis text not null default 'No synopsis available.',
  poster_url text,
  backdrop_url text,
  cast_members jsonb not null default '[]'::jsonb,
  trailer_youtube_id text,
  trailer_url text,
  is_rewatch boolean not null default false,
  personal_note text,
  rating numeric(3,1) check (rating is null or (rating >= 0 and rating <= 10)),
  is_top_pick boolean not null default false,
  sort_order integer not null default 0,
  added_at timestamptz not null default now()
);

create index if not exists idx_wrapped_items_user_year
  on public.wrapped_items (user_id, year);

create index if not exists idx_wrapped_items_section
  on public.wrapped_items (user_id, year, category, section);

create table if not exists public.wrapped_share_links (
  id uuid primary key,
  user_id uuid not null references public.wrapped_users(id) on delete cascade,
  year integer not null,
  token text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, year)
);

-- Enable Row Level Security with no public policies so only the server-side
-- service role key can read/write directly.
alter table public.wrapped_users enable row level security;
alter table public.wrapped_items enable row level security;
alter table public.wrapped_share_links enable row level security;
