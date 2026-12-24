-- 0003_likes.sql
-- The only way a like is written. It SETS a state; it never flips one.
-- Sent twice, "make it liked" leaves it liked. Sent twice, "flip it" undoes
-- itself, and a phone on a bad network sends things twice.

create or replace function public.set_post_like(p_post_id uuid, p_liked boolean)
returns table (liked_by_me boolean, like_version bigint, like_count bigint)
language plpgsql security definer set search_path = '' as $$
declare
  v_me   uuid := (select auth.uid());
  v_like public.likes;
begin
  if v_me is null then
    raise exception 'NOT_SIGNED_IN';
  end if;

  -- The same answer for a post that is deleted, blocked or was never there.
  -- Telling them apart would let someone find out who blocked them.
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

  -- Make sure the row exists (as "not liked"), then lock it. Two requests
  -- for the same person and post now wait for each other.
  insert into public.likes (post_id, liker_id, unliked_at)
  values (p_post_id, v_me, now())
  on conflict do nothing;

  select * into v_like
    from public.likes l
   where l.post_id = p_post_id and l.liker_id = v_me
     for update;

  -- Already in the state that was asked for: change nothing at all.
  if (v_like.unliked_at is null) is distinct from p_liked then
    update public.likes l
       set unliked_at = case when p_liked then null else now() end,
           liked_at   = case when p_liked then now() else l.liked_at end,
           version    = l.version + 1
     where l.post_id = p_post_id and l.liker_id = v_me
    returning * into v_like;
  end if;

  return query
    select v_like.unliked_at is null,
           v_like.version,
           (select count(*) from public.likes l
             where l.post_id = p_post_id and l.unliked_at is null);
end;
$$;

revoke execute on function public.set_post_like(uuid, boolean) from public, anon;
grant  execute on function public.set_post_like(uuid, boolean) to authenticated;
