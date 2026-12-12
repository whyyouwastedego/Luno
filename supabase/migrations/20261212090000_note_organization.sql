-- Additive note organization fields. Existing note rows and RLS policies are preserved.
create table if not exists public.user_note_folders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  name text not null check (length(trim(name)) between 1 and 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_note_folders_user_id_id_key unique (user_id, id)
);

create unique index if not exists user_note_folders_user_name_idx
  on public.user_note_folders (user_id, lower(name));

alter table public.user_notes
  add column if not exists folder_id uuid,
  add column if not exists is_favorite boolean not null default false,
  add column if not exists is_pinned boolean not null default false,
  add column if not exists deleted_at timestamptz;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'user_notes_folder_id_fkey' and conrelid = 'public.user_notes'::regclass
  ) then
    alter table public.user_notes
      add constraint user_notes_folder_id_fkey
      foreign key (folder_id) references public.user_note_folders(id) on delete set null;
  end if;
end $$;

create index if not exists user_notes_user_folder_idx
  on public.user_notes (user_id, folder_id) where deleted_at is null;
create index if not exists user_notes_user_favorites_idx
  on public.user_notes (user_id, updated_at desc) where is_favorite and deleted_at is null;
create index if not exists user_notes_user_pinned_idx
  on public.user_notes (user_id, updated_at desc) where is_pinned and deleted_at is null;

alter table public.user_note_folders enable row level security;

drop policy if exists "Users can read their own note folders" on public.user_note_folders;
create policy "Users can read their own note folders"
  on public.user_note_folders for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can create their own note folders" on public.user_note_folders;
create policy "Users can create their own note folders"
  on public.user_note_folders for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own note folders" on public.user_note_folders;
create policy "Users can update their own note folders"
  on public.user_note_folders for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete their own note folders" on public.user_note_folders;
create policy "Users can delete their own note folders"
  on public.user_note_folders for delete to authenticated
  using (auth.uid() = user_id);

grant select, insert, update, delete on public.user_note_folders to authenticated;

-- Validate folder ownership whenever a note is created or moved.
drop policy if exists "Users can create their own notes" on public.user_notes;
create policy "Users can create their own notes"
  on public.user_notes for insert to authenticated
  with check (
    auth.uid() = user_id
    and (folder_id is null or exists (
      select 1 from public.user_note_folders f
      where f.id = folder_id and f.user_id = auth.uid()
    ))
  );

drop policy if exists "Users can update their own notes" on public.user_notes;
create policy "Users can update their own notes"
  on public.user_notes for update to authenticated
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and (folder_id is null or exists (
      select 1 from public.user_note_folders f
      where f.id = folder_id and f.user_id = auth.uid()
    ))
  );
