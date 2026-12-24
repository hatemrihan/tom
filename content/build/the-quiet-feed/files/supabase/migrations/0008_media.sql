-- 0008_media.sql
-- A private bucket for post photos. A public bucket's link works for anyone
-- who ever sees it, for ever, signed in or not.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('post-media', 'post-media', false, 5242880,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
   set public             = excluded.public,
       file_size_limit    = excluded.file_size_limit,
       allowed_mime_types = excluded.allowed_mime_types;

-- Upload only into a folder named after your own id: <my id>/<file>.
create policy "people upload into their own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'post-media'
              and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Signed-in people may read. Storage also reads the row back after an
-- upload, so without this policy every upload fails.
create policy "signed-in people read post media" on storage.objects
  for select to authenticated
  using (bucket_id = 'post-media');
