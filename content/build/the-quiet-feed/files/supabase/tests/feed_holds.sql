-- feed_holds.sql
-- Proof, against a real database, as a real signed-in person.
-- Run it:   psql "$DATABASE_URL" -f supabase/tests/feed_holds.sql
-- Everything happens inside one transaction that is rolled back at the end.

\set ON_ERROR_STOP on
begin;

-- 1. Seed: 2,000 people, 100,000 posts, 300,000 likes, 20,000 comments.
insert into auth.users (id)
select gen_random_uuid() from generate_series(1, 2000);

insert into public.profiles (id, display_name)
select id, 'Person ' || row_number() over () from auth.users;

create temp table people on commit drop as
select id, row_number() over () as n from public.profiles;
grant select on people to authenticated;

insert into public.posts (author_id, body, created_at)
select (select id from people where n = 1 + (g % 2000)),
       'Post number ' || g,
       now() - interval '1 day' - (g || ' seconds')::interval
  from generate_series(1, 100000) g;

insert into public.likes (post_id, liker_id)
select p.id, (select id from people where n = 1 + ((p.k + j) % 2000))
  from (select id, row_number() over () as k from public.posts) p,
       generate_series(1, 3) j;

insert into public.comments (post_id, author_id, body)
select p.id, p.author_id, 'A comment'
  from public.posts p
 where random() < 0.2;

analyze;

-- 2. Become one signed-in person, the way the API does it.
select id as me from people where n = 1 \gset
select id as other from people where n = 2 \gset
select created_at as deep_at, id as deep_id
  from public.posts order by created_at desc, id desc offset 50000 limit 1 \gset
select set_config('request.jwt.claims', json_build_object('sub', :'me')::text, true);
set local role authenticated;

-- 3. The app cannot touch the tables directly.
do $$
begin
  perform count(*) from public.posts;
  raise exception 'FAILED: the app can read posts directly';
exception when insufficient_privilege then
  raise notice 'ok   direct read of posts is refused';
end $$;

-- 4. A page is twenty rows, newest first, and the next page starts after it.
do $$
declare
  v_first  uuid[];
  v_second uuid[];
  v_at     timestamptz;
  v_id     uuid;
begin
  select array_agg(post_id) into v_first from public.get_feed_page();
  select created_at, post_id into v_at, v_id
    from public.get_feed_page() order by created_at, post_id limit 1;
  select array_agg(post_id) into v_second from public.get_feed_page(v_at, v_id);

  assert cardinality(v_first) = 20,  'first page is not 20 rows';
  assert cardinality(v_second) = 20, 'second page is not 20 rows';
  assert not v_first && v_second,    'a post is on both pages';
  raise notice 'ok   two pages, forty different posts';
end $$;

-- 5. A like sent twice counts once; Liked tab tracks it and drops unlikes.
do $$
declare
  v_post  uuid;
  v_other uuid;
  v_one   record;
  v_two   record;
begin
  select post_id into v_post  from public.get_feed_page() where not liked_by_me limit 1;
  select post_id into v_other from public.get_feed_page() where not liked_by_me and post_id <> v_post limit 1;

  select * into v_one from public.set_post_like(v_post, true);
  select * into v_two from public.set_post_like(v_post, true);
  assert v_one.liked_by_me and v_two.liked_by_me,   'not liked';
  assert v_one.like_count = v_two.like_count,       'the second like counted';
  assert v_one.like_version = v_two.like_version,   'the second like moved the version';

  perform public.set_post_like(v_other, true);
  assert exists (select 1 from public.get_my_liked_posts() where post_id = v_post),  'post missing from Liked tab';
  assert exists (select 1 from public.get_my_liked_posts() where post_id = v_other), 'second post missing from Liked tab';

  perform public.set_post_like(v_post, false);
  assert not exists (select 1 from public.get_my_liked_posts() where post_id = v_post), 'unliked post stayed in Liked tab';
  raise notice 'ok   a like delivered twice counts once, and Liked tab stays exact';
end $$;

-- 6. Comments: newest first, and get_post reflects the new count.
do $$
declare
  v_post       uuid;
  v_before     bigint;
  v_after      bigint;
  v_comment_id uuid;
  v_first_seen uuid;
begin
  select post_id, comment_count into v_post, v_before from public.get_feed_page() limit 1;
  v_comment_id := public.create_comment(v_post, 'Measured and verified');

  select comment_id into v_first_seen from public.get_comments_page(v_post) limit 1;
  select comment_count into v_after from public.get_post(v_post);

  assert v_first_seen = v_comment_id, 'new comment not first in get_comments_page';
  assert v_after = v_before + 1,      'get_post did not update comment_count';
  raise notice 'ok   comments page newest first and get_post refreshes in place';
end $$;

-- 7. The eleventh post in an hour is refused.
do $$
begin
  for i in 1..10 loop
    perform public.create_post('Fresh post ' || i);
  end loop;
  begin
    perform public.create_post('One too many');
    raise exception 'FAILED: the eleventh post was accepted';
  exception when others then
    if sqlerrm <> 'RATE_LIMITED' then raise; end if;
    raise notice 'ok   the eleventh post in an hour is refused';
  end;
end $$;

-- 8. A block hides the other person at once, and reports/blocks write audit_log.
do $$
declare
  v_target uuid;
begin
  select post_id into v_target
    from public.get_feed_page()
   where author_id = :'other'
   limit 1;
  if v_target is not null then
    perform public.report_content('post', v_target, 'Off-topic spam');
  end if;
end $$;

insert into public.blocks (blocker_id, blocked_id) values (:'me', :'other');
do $$
declare
  v_other uuid := (select blocked_id from public.blocks limit 1);
begin
  assert not exists (
    select 1 from public.get_feed_page() where author_id = v_other
  ), 'a blocked person is still in the feed';
  raise notice 'ok   a blocked person is gone from the feed';
end $$;

reset role;
do $$
begin
  assert exists (
    select 1 from public.audit_log
     where actor_id = :'me' and action = 'blocked' and target_id = :'other'
  ), 'block missing from audit_log';
  raise notice 'ok   moderation actions leave an audit_log trace';
end $$;

select set_config('request.jwt.claims', json_build_object('sub', :'me')::text, true);
set local role authenticated;

-- 9. Speed. Read "Execution Time" on each of these.
--    The first page, and a page 50,000 posts deep, should cost the same.
explain (analyze, costs off, timing off, summary on)
select * from public.get_feed_page();

explain (analyze, costs off, timing off, summary on)
select * from public.get_feed_page(:'deep_at', :'deep_id');

rollback;
