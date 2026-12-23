-- Wrapped — Supabase / PostgreSQL Schema
-- Run this SQL in your Supabase project's SQL Editor to enable cloud storage.
-- Server routes connect using SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY.

create table if not exists public.wrapped_users (
  id uuid primary key,
  display_name text not null,
  handle text unique,
  bio text,
  avatar_url text,
  is_public boolean not null default true,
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
  memory_tag text,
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

create table if not exists public.wrapped_follows (
  follower_id uuid not null references public.wrapped_users(id) on delete cascade,
  following_id uuid not null references public.wrapped_users(id) on delete cascade,
  status text not null default 'accepted' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

create index if not exists idx_wrapped_follows_following
  on public.wrapped_follows (following_id);

create index if not exists idx_wrapped_follows_status_target
  on public.wrapped_follows (following_id, status);

create table if not exists public.wrapped_messages (
  id uuid primary key,
  sender_id uuid not null references public.wrapped_users(id) on delete cascade,
  recipient_id uuid not null references public.wrapped_users(id) on delete cascade,
  body text not null,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  check (sender_id <> recipient_id),
  check (char_length(body) between 1 and 2000)
);

create index if not exists idx_wrapped_messages_pair
  on public.wrapped_messages (sender_id, recipient_id, created_at);

create index if not exists idx_wrapped_messages_recipient_unread
  on public.wrapped_messages (recipient_id, read_at) where read_at is null;

create table if not exists public.wrapped_awards (
  id uuid primary key,
  user_id uuid not null references public.wrapped_users(id) on delete cascade,
  year integer not null,
  award_name text not null,
  item_id uuid references public.wrapped_items(id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists idx_wrapped_awards_user_year
  on public.wrapped_awards (user_id, year);

create table if not exists public.wrapped_push_subscriptions (
  id uuid primary key,
  user_id uuid not null references public.wrapped_users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists idx_wrapped_push_subs_user
  on public.wrapped_push_subscriptions (user_id);

-- Enable Row Level Security with no public policies so only the server-side
-- service role key can read/write directly.
alter table public.wrapped_users enable row level security;
alter table public.wrapped_items enable row level security;
alter table public.wrapped_share_links enable row level security;
alter table public.wrapped_follows enable row level security;
alter table public.wrapped_messages enable row level security;
alter table public.wrapped_awards enable row level security;
alter table public.wrapped_push_subscriptions enable row level security;
