-- Private note attachments. This migration preserves existing rows and RLS.
alter table public.user_notes
  add column if not exists attachments jsonb not null default '[]'::jsonb;

insert into storage.buckets (id, name, public, file_size_limit)
values ('note-attachments', 'note-attachments', false, 52428800)
on conflict (id) do update
  set public = false,
      file_size_limit = 52428800;

drop policy if exists "Users can upload their own note attachments" on storage.objects;
create policy "Users can upload their own note attachments"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'note-attachments'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can read their own note attachments" on storage.objects;
create policy "Users can read their own note attachments"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'note-attachments'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete their own note attachments" on storage.objects;
create policy "Users can delete their own note attachments"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'note-attachments'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
