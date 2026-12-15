-- Private image storage for personal Excalidraw boards.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('board-assets', 'board-assets', false, 20971520, array['image/png','image/jpeg','image/webp','image/gif','image/svg+xml'])
on conflict (id) do update set public = false, file_size_limit = 20971520;

drop policy if exists "Users can read their own board assets" on storage.objects;
create policy "Users can read their own board assets"
on storage.objects for select to authenticated
using (bucket_id = 'board-assets' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users can upload their own board assets" on storage.objects;
create policy "Users can upload their own board assets"
on storage.objects for insert to authenticated
with check (bucket_id = 'board-assets' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users can update their own board assets" on storage.objects;
create policy "Users can update their own board assets"
on storage.objects for update to authenticated
using (bucket_id = 'board-assets' and (storage.foldername(name))[1] = auth.uid()::text)
with check (bucket_id = 'board-assets' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users can delete their own board assets" on storage.objects;
create policy "Users can delete their own board assets"
on storage.objects for delete to authenticated
using (bucket_id = 'board-assets' and (storage.foldername(name))[1] = auth.uid()::text);
