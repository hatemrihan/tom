-- 0005_posts.sql
-- The only way a post is written or removed. The app can show a counter and
-- a warning; this is where the limits are actually kept.

-- Makes "how many did this person post in the last hour" one short read.
create index posts_author_recent_idx on public.posts (author_id, created_at desc);

create or replace function public.create_post(
  p_body        text,
  p_media_paths text[] default '{}'
)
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

  if char_length(v_body) not between 1 and 2000 then
    raise exception 'BODY_LENGTH';
  end if;

  if coalesce(cardinality(p_media_paths), 0) > 10 then
    raise exception 'TOO_MANY_PHOTOS';
  end if;

  -- A person may only attach files from their own folder in storage.
  if exists (
    select 1 from unnest(p_media_paths) as path
     where path not like v_me::text || '/%'
  ) then
    raise exception 'NOT_YOUR_FILE';
  end if;

  if (select count(*) from public.posts
       where author_id = v_me
         and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'RATE_LIMITED';
  end if;

  insert into public.posts (author_id, body)
  values (v_me, v_body)
  returning id into v_id;

  insert into public.post_media (post_id, position, media_path)
  select v_id, item.position, item.path
    from unnest(p_media_paths) with ordinality as item (path, position);

  return v_id;
end;
$$;

-- Deleting is a mark, and only on your own post. The row stays for the
-- people who have to answer a report about it later.
create or replace function public.delete_post(p_post_id uuid)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.posts
     set is_deleted = true
   where id = p_post_id
     and author_id = (select auth.uid())
     and not is_deleted;

  if not found then
    raise exception 'POST_NOT_FOUND';
  end if;
end;
$$;

revoke execute on function public.create_post(text, text[]) from public, anon;
revoke execute on function public.delete_post(uuid)         from public, anon;
grant  execute on function public.create_post(text, text[]) to authenticated;
grant  execute on function public.delete_post(uuid)         to authenticated;
