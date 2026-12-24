-- 0002_feed.sql
-- One screen of the feed in ONE call: the posts, each author, the photos,
-- both counts and "did I like it". Also one single-post lookup so closing
-- a thread refreshes that post in place without reloading the whole feed.

-- The index is in the same order the feed is read in, so the database walks
-- it from the top and stops after twenty rows.
create index posts_feed_idx on public.posts (created_at desc, id desc)
  where not is_deleted;

create index likes_live_idx    on public.likes (post_id) where unliked_at is null;
-- "Which posts did I like": without it, that question reads every like.
create index likes_mine_idx    on public.likes (liker_id, post_id) where unliked_at is null;
create index comments_post_idx on public.comments (post_id) where not is_deleted;
create index blocks_blocked_idx on public.blocks (blocked_id);

create or replace function public.get_feed_page(
  p_before_created_at timestamptz default null,
  p_before_id         uuid        default null,
  p_limit             int         default 20
)
returns table (
  post_id       uuid,
  body          text,
  created_at    timestamptz,
  author_id     uuid,
  author_name   text,
  media_paths   text[],
  like_count    bigint,
  comment_count bigint,
  liked_by_me   boolean
)
-- Runs with its owner's rights, because the app cannot read the tables.
-- So whatever this function does not check, nothing will.
language sql stable security definer set search_path = '' as $$
  select
    p.id,
    p.body,
    p.created_at,
    p.author_id,
    author.display_name,
    coalesce(media.paths, array[]::text[]),
    coalesce(likes.total, 0),
    coalesce(comments.total, 0),
    mine.liked
  from public.posts p
  join public.profiles author on author.id = p.author_id
  left join lateral (
    select array_agg(m.media_path order by m.position) as paths
      from public.post_media m
     where m.post_id = p.id) media on true
  left join lateral (
    select count(*) as total from public.likes l
     where l.post_id = p.id and l.unliked_at is null) likes on true
  left join lateral (
    select count(*) as total from public.comments c
     where c.post_id = p.id and not c.is_deleted) comments on true
  left join lateral (
    select exists (
      select 1 from public.likes l
       where l.post_id = p.id
         and l.liker_id = (select auth.uid())
         and l.unliked_at is null) as liked) mine on true
  -- Keep this line bare. Wrapped inside an OR, the database can no longer
  -- use posts_feed_idx and reads every post before it sorts them.
  where not p.is_deleted
    and (select auth.uid()) is not null
    and (author.status = 'active' or author.id = (select auth.uid()))
    -- A block hides two people from each other. Written here, as NOT EXISTS,
    -- so the database can plan it as a join. Do not move it into a function.
    and not exists (
      select 1 from public.blocks b
       where (b.blocker_id = (select auth.uid()) and b.blocked_id = p.author_id)
          or (b.blocker_id = p.author_id and b.blocked_id = (select auth.uid())))
    -- The cursor: everything strictly older than the last row you were given.
    -- With no cursor it compares against "the end of time", so the first
    -- page and every later page are the same query and use the same index.
    and (p.created_at, p.id) < (
          coalesce(p_before_created_at, 'infinity'::timestamptz),
          coalesce(p_before_id, 'ffffffff-ffff-ffff-ffff-ffffffffffff'::uuid))
  order by p.created_at desc, p.id desc
  limit least(greatest(coalesce(p_limit, 20), 1), 20);
$$;

-- Re-reads one post in place when a reader closes the post detail screen.
create or replace function public.get_post(p_post_id uuid)
returns table (
  post_id       uuid,
  body          text,
  created_at    timestamptz,
  author_id     uuid,
  author_name   text,
  media_paths   text[],
  like_count    bigint,
  comment_count bigint,
  liked_by_me   boolean
)
language sql stable security definer set search_path = '' as $$
  select
    p.id,
    p.body,
    p.created_at,
    p.author_id,
    author.display_name,
    coalesce(media.paths, array[]::text[]),
    coalesce(likes.total, 0),
    coalesce(comments.total, 0),
    mine.liked
  from public.posts p
  join public.profiles author on author.id = p.author_id
  left join lateral (
    select array_agg(m.media_path order by m.position) as paths
      from public.post_media m
     where m.post_id = p.id) media on true
  left join lateral (
    select count(*) as total from public.likes l
     where l.post_id = p.id and l.unliked_at is null) likes on true
  left join lateral (
    select count(*) as total from public.comments c
     where c.post_id = p.id and not c.is_deleted) comments on true
  left join lateral (
    select exists (
      select 1 from public.likes l
       where l.post_id = p.id
         and l.liker_id = (select auth.uid())
         and l.unliked_at is null) as liked) mine on true
  where p.id = p_post_id
    and not p.is_deleted
    and (select auth.uid()) is not null
    and (author.status = 'active' or author.id = (select auth.uid()))
    and not exists (
      select 1 from public.blocks b
       where (b.blocker_id = (select auth.uid()) and b.blocked_id = p.author_id)
          or (b.blocker_id = p.author_id and b.blocked_id = (select auth.uid())));
$$;

revoke execute on function public.get_feed_page(timestamptz, uuid, int) from public, anon;
revoke execute on function public.get_post(uuid)                        from public, anon;
grant  execute on function public.get_feed_page(timestamptz, uuid, int) to authenticated;
grant  execute on function public.get_post(uuid)                        to authenticated;
