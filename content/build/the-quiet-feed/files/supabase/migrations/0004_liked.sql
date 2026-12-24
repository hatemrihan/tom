-- 0004_liked.sql
-- The Liked tab is its own list ordered by when YOU liked each post,
-- never the feed filtered on the phone.

create index likes_my_recent_idx
  on public.likes (liker_id, liked_at desc, post_id desc)
  where unliked_at is null;

create or replace function public.get_my_liked_posts(
  p_before_liked_at timestamptz default null,
  p_before_post_id  uuid        default null,
  p_limit           int         default 20
)
returns table (
  post_id       uuid,
  body          text,
  created_at    timestamptz,
  liked_at      timestamptz,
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
    l.liked_at,
    p.author_id,
    author.display_name,
    coalesce(media.paths, array[]::text[]),
    coalesce(likes.total, 0),
    coalesce(comments.total, 0),
    true
  from public.likes l
  join public.posts p on p.id = l.post_id
  join public.profiles author on author.id = p.author_id
  left join lateral (
    select array_agg(m.media_path order by m.position) as paths
      from public.post_media m
     where m.post_id = p.id) media on true
  left join lateral (
    select count(*) as total from public.likes all_likes
     where all_likes.post_id = p.id and all_likes.unliked_at is null) likes on true
  left join lateral (
    select count(*) as total from public.comments c
     where c.post_id = p.id and not c.is_deleted) comments on true
  where l.liker_id = (select auth.uid())
    and l.unliked_at is null
    and (select auth.uid()) is not null
    and not p.is_deleted
    and (author.status = 'active' or author.id = (select auth.uid()))
    and not exists (
      select 1 from public.blocks b
       where (b.blocker_id = (select auth.uid()) and b.blocked_id = p.author_id)
          or (b.blocker_id = p.author_id and b.blocked_id = (select auth.uid())))
    and (l.liked_at, l.post_id) < (
          coalesce(p_before_liked_at, 'infinity'::timestamptz),
          coalesce(p_before_post_id, 'ffffffff-ffff-ffff-ffff-ffffffffffff'::uuid))
  order by l.liked_at desc, l.post_id desc
  limit least(greatest(coalesce(p_limit, 20), 1), 20);
$$;

revoke execute on function public.get_my_liked_posts(timestamptz, uuid, int) from public, anon;
grant  execute on function public.get_my_liked_posts(timestamptz, uuid, int) to authenticated;
