-- Version history keeps up to 30 prior note bodies per note.
-- Encrypted notes remain encrypted in history.
create table if not exists public.user_note_versions (
  id uuid primary key default gen_random_uuid(),
  note_id uuid not null references public.user_notes(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  content text not null,
  is_encrypted boolean not null default false,
  encryption_salt text,
  encryption_iv text,
  created_at timestamptz not null default now()
);

create index if not exists user_note_versions_note_created_idx
  on public.user_note_versions (note_id, created_at desc);

alter table public.user_note_versions enable row level security;

drop policy if exists "Users can read their own note versions" on public.user_note_versions;
create policy "Users can read their own note versions"
  on public.user_note_versions for select to authenticated
  using (auth.uid() = user_id);

grant select on public.user_note_versions to authenticated;

create or replace function public.capture_user_note_version()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if old.title is distinct from new.title
    or old.content is distinct from new.content
    or old.is_encrypted is distinct from new.is_encrypted
    or old.encryption_salt is distinct from new.encryption_salt
    or old.encryption_iv is distinct from new.encryption_iv then
    insert into public.user_note_versions (
      note_id, user_id, title, content, is_encrypted, encryption_salt, encryption_iv
    ) values (
      old.id, old.user_id, old.title, old.content, old.is_encrypted, old.encryption_salt, old.encryption_iv
    );

    delete from public.user_note_versions
    where id in (
      select id
      from public.user_note_versions
      where note_id = old.id
      order by created_at desc, id desc
      offset 30
    );
  end if;
  return new;
end;
$$;

drop trigger if exists user_notes_capture_version on public.user_notes;
create trigger user_notes_capture_version
  before update on public.user_notes
  for each row execute function public.capture_user_note_version();
