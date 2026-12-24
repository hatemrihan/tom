-- 0001_tables.sql
-- The tables, and one rule: an app can read or write none of them directly.
-- Everything goes through the functions in the next files.

create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  status       text not null default 'active' check (status in ('active', 'banned')),
  created_at   timestamptz not null default now()
);

create table public.posts (
  id         uuid primary key default gen_random_uuid(),
  author_id  uuid not null references public.profiles (id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now(),
  is_deleted boolean not null default false
);

-- A row stores the file's PATH in storage. Never a link: links expire.
create table public.post_media (
  post_id    uuid not null references public.posts (id) on delete cascade,
  position   int  not null,
  media_path text not null,
  primary key (post_id, position)
);

create table public.comments (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references public.posts (id) on delete cascade,
  author_id  uuid not null references public.profiles (id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 600),
  created_at timestamptz not null default now(),
  is_deleted boolean not null default false
);

-- One row per person per post, for ever. An unlike marks the row; it does
-- not delete it. `version` goes up by one each time the state really changes.
create table public.likes (
  post_id    uuid not null references public.posts (id) on delete cascade,
  liker_id   uuid not null references public.profiles (id) on delete cascade,
  liked_at   timestamptz not null default now(),
  unliked_at timestamptz,
  version    bigint not null default 0,
  primary key (post_id, liker_id)
);

create table public.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);

-- Store rules require a way to report any post or comment.
create table public.reports (
  id          uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_type text not null check (target_type in ('post', 'comment')),
  target_id   uuid not null,
  reason      text not null check (char_length(btrim(reason)) between 1 and 500),
  created_at  timestamptz not null default now(),
  unique (reporter_id, target_type, target_id)
);

-- Written by database triggers and moderation functions, so every delete,
-- report and block leaves a trace regardless of where it came from.
create table public.audit_log (
  id          uuid primary key default gen_random_uuid(),
  actor_id    uuid,
  action      text not null check (action in ('post_deleted', 'comment_deleted', 'reported', 'blocked')),
  target_type text not null check (target_type in ('post', 'comment', 'profile')),
  target_id   uuid not null,
  created_at  timestamptz not null default now()
);

-- Row level security on, with no policy: a signed-in app gets nothing from
-- these tables. The revoke says the same thing a second time, on purpose.
alter table public.profiles   enable row level security;
alter table public.posts      enable row level security;
alter table public.post_media enable row level security;
alter table public.comments   enable row level security;
alter table public.likes      enable row level security;
alter table public.blocks     enable row level security;
alter table public.reports    enable row level security;
alter table public.audit_log  enable row level security;

revoke all on public.profiles, public.posts, public.post_media,
              public.comments, public.likes, public.blocks,
              public.reports, public.audit_log
  from anon, authenticated;
