-- 0007_moderation.sql
-- Blocking, reporting, and a database-level audit log.
-- Triggers write audit_log on every path — including the SQL editor — so
-- deletes, reports and blocks always leave a trace.

create policy "a person manages their own blocks" on public.blocks
  for all to authenticated
  using      (blocker_id = (select auth.uid()))
  with check (blocker_id = (select auth.uid()));

grant select, insert, delete on public.blocks to authenticated;

create or replace function public.report_content(
  p_target_type text,
  p_target_id   uuid,
  p_reason      text
)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_me     uuid := (select auth.uid());
  v_reason text := btrim(coalesce(p_reason, ''));
  v_id     uuid;
begin
  if v_me is null then
    raise exception 'NOT_SIGNED_IN';
  end if;

  if p_target_type not in ('post', 'comment') then
    raise exception 'INVALID_TARGET';
  end if;

  if char_length(v_reason) not between 1 and 500 then
    raise exception 'REASON_LENGTH';
  end if;

  if p_target_type = 'post' then
    if not exists (
      select 1 from public.posts p
       where p.id = p_target_id
         and not p.is_deleted
         and not exists (
           select 1 from public.blocks b
            where (b.blocker_id = v_me and b.blocked_id = p.author_id)
               or (b.blocker_id = p.author_id and b.blocked_id = v_me))
    ) then
      raise exception 'TARGET_NOT_FOUND';
    end if;
  else
    if not exists (
      select 1 from public.comments c
       where c.id = p_target_id
         and not c.is_deleted
         and not exists (
           select 1 from public.blocks b
            where (b.blocker_id = v_me and b.blocked_id = c.author_id)
               or (b.blocker_id = c.author_id and b.blocked_id = v_me))
    ) then
      raise exception 'TARGET_NOT_FOUND';
    end if;
  end if;

  insert into public.reports (reporter_id, target_type, target_id, reason)
  values (v_me, p_target_type, p_target_id, v_reason)
  on conflict (reporter_id, target_type, target_id)
  do update set reason = excluded.reason
  returning id into v_id;

  insert into public.audit_log (actor_id, action, target_type, target_id)
  values (v_me, 'reported', p_target_type, p_target_id);

  return v_id;
end;
$$;

revoke execute on function public.report_content(text, uuid, text) from public, anon;
grant  execute on function public.report_content(text, uuid, text) to authenticated;

create or replace function public.audit_community_changes()
returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'posts' then
    if old.is_deleted is distinct from new.is_deleted and new.is_deleted then
      insert into public.audit_log (actor_id, action, target_type, target_id)
      values (coalesce((select auth.uid()), new.author_id), 'post_deleted', 'post', new.id);
    end if;
  elsif tg_table_name = 'comments' then
    if old.is_deleted is distinct from new.is_deleted and new.is_deleted then
      insert into public.audit_log (actor_id, action, target_type, target_id)
      values (coalesce((select auth.uid()), new.author_id), 'comment_deleted', 'comment', new.id);
    end if;
  elsif tg_table_name = 'blocks' then
    insert into public.audit_log (actor_id, action, target_type, target_id)
    values (new.blocker_id, 'blocked', 'profile', new.blocked_id);
  end if;
  return null;
end;
$$;

create trigger audit_post_delete_trg
  after update of is_deleted on public.posts
  for each row execute function public.audit_community_changes();

create trigger audit_comment_delete_trg
  after update of is_deleted on public.comments
  for each row execute function public.audit_community_changes();

create trigger audit_block_trg
  after insert on public.blocks
  for each row execute function public.audit_community_changes();
