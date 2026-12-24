-- 0006_comments.sql
-- Comments read newest first so the cursor and the list stay aligned.
-- Changing the order means changing get_comments_page, never reversing
-- on the phone.

create index comments_feed_idx
  on public.comments (post_id, created_at desc, id desc)
  where not is_deleted;

create index comments_author_recent_idx
  on public.comments (author_id, created_at desc);

create or replace function public.get_comments_page(
  p_post_id           uuid,
  p_before_created_at timestamptz default null,
  p_before_id         uuid        default null,
  p_limit             int         default 20
)
returns table (
  comment_id  uuid,
  post_id     uuid,
  author_id   uuid,
  author_name text,
  body        text,
  created_at  timestamptz
)
language sql stable security definer set search_path = '' as $$
  select
    c.id,
    c.post_id,
    c.author_id,
    author.display_name,
    c.body,
    c.created_at
  from public.comments c
  join public.posts p on p.id = c.post_id
  join public.profiles p_author on p_author.id = p.author_id
  join public.profiles author   on author.id   = c.author_id
  where c.post_id = p_post_id
    and (select auth.uid()) is not null
    and not p.is_deleted
    and not c.is_deleted
    and (p_author.status = 'active' or p_author.id = (select auth.uid()))
    and (author.status = 'active' or author.id = (select auth.uid()))
    and not exists (
      select 1 from public.blocks b
       where (b.blocker_id = (select auth.uid()) and b.blocked_id = p.author_id)
          or (b.blocker_id = p.author_id and b.blocked_id = (select auth.uid())))
    and not exists (
      select 1 from public.blocks b
       where (b.blocker_id = (select auth.uid()) and b.blocked_id = c.author_id)
          or (b.blocker_id = c.author_id and b.blocked_id = (select auth.uid())))
    and (c.created_at, c.id) < (
          coalesce(p_before_created_at, 'infinity'::timestamptz),
          coalesce(p_before_id, 'ffffffff-ffff-ffff-ffff-ffffffffffff'::uuid))
  order by c.created_at desc, c.id desc
  limit least(greatest(coalesce(p_limit, 20), 1), 20);
$$;

create or replace function public.create_comment(p_post_id uuid, p_body text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_me   uuid := (select auth.uid());
  v_body text := btrim(coalesce(p_body, ''));
  v_id   uuid;
begin
  if not exists (
    select 1 from public.profiles where id = v_me and status = 'active'
  ) then
    raise exception 'ACCOUNT_NOT_ACTIVE';
  end if;

  if not exists (
    select 1
      from public.posts p
      join public.profiles author on author.id = p.author_id
     where p.id = p_post_id
       and not p.is_deleted
       and (author.status = 'active' or author.id = v_me)
       and not exists (
         select 1 from public.blocks b
          where (b.blocker_id = v_me and b.blocked_id = p.author_id)
             or (b.blocker_id = p.author_id and b.blocked_id = v_me))
  ) then
    raise exception 'POST_NOT_FOUND';
  end if;

  if char_length(v_body) not between 1 and 600 then
    raise exception 'BODY_LENGTH';
  end if;

  if (select count(*) from public.comments
       where author_id = v_me
         and created_at > now() - interval '1 hour') >= 60 then
    raise exception 'RATE_LIMITED';
  end if;

  insert into public.comments (post_id, author_id, body)
  values (p_post_id, v_me, v_body)
  returning id into v_id;

  return v_id;
end;
$$;

create or replace function public.delete_comment(p_comment_id uuid)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.comments
     set is_deleted = true
   where id = p_comment_id
     and author_id = (select auth.uid())
     and not is_deleted;

  if not found then
    raise exception 'COMMENT_NOT_FOUND';
  end if;
end;
$$;

revoke execute on function public.get_comments_page(uuid, timestamptz, uuid, int) from public, anon;
revoke execute on function public.create_comment(uuid, text)                      from public, anon;
revoke execute on function public.delete_comment(uuid)                            from public, anon;
grant  execute on function public.get_comments_page(uuid, timestamptz, uuid, int) to authenticated;
grant  execute on function public.create_comment(uuid, text)                      to authenticated;
grant  execute on function public.delete_comment(uuid)                            to authenticated;
