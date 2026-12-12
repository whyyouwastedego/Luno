-- Luno: private notes for authenticated users.
create table if not exists public.user_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null default 'Без названия',
  content text not null default '',
  is_encrypted boolean not null default false,
  encryption_salt text,
  encryption_iv text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_notes_encryption_metadata check (
    (is_encrypted = false and encryption_salt is null and encryption_iv is null)
    or
    (is_encrypted = true and encryption_salt is not null and encryption_iv is not null)
  )
);

create index if not exists user_notes_user_updated_idx
  on public.user_notes (user_id, updated_at desc);

alter table public.user_notes enable row level security;

drop policy if exists "Users can read their own notes" on public.user_notes;
create policy "Users can read their own notes"
  on public.user_notes for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can create their own notes" on public.user_notes;
create policy "Users can create their own notes"
  on public.user_notes for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own notes" on public.user_notes;
create policy "Users can update their own notes"
  on public.user_notes for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own notes" on public.user_notes;
create policy "Users can delete their own notes"
  on public.user_notes for delete to authenticated
  using (auth.uid() = user_id);

grant select, insert, update, delete on public.user_notes to authenticated;


-- Private file storage for note images and attachments.
alter table public.user_notes
  add column if not exists attachments jsonb not null default '[]'::jsonb;

insert into storage.buckets (id, name, public, file_size_limit)
values ('note-attachments', 'note-attachments', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = 52428800;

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
