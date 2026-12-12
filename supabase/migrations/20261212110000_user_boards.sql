-- Luno: one private board per authenticated account.
create table if not exists public.user_boards (
  user_id uuid primary key references auth.users(id) on delete cascade,
  board_name text not null default 'Моё пространство',
  scene jsonb not null default '{"elements":[],"appState":{"viewBackgroundColor":"#f6f5f0","gridSize":20},"files":{}}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_boards
  add column if not exists board_name text not null default 'Моё пространство',
  add column if not exists scene jsonb not null default '{"elements":[],"appState":{"viewBackgroundColor":"#f6f5f0","gridSize":20},"files":{}}'::jsonb,
  add column if not exists updated_at timestamptz not null default now();

alter table public.user_boards enable row level security;

drop policy if exists "Users can read their own board" on public.user_boards;
create policy "Users can read their own board"
  on public.user_boards for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can create their own board" on public.user_boards;
create policy "Users can create their own board"
  on public.user_boards for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update their own board" on public.user_boards;
create policy "Users can update their own board"
  on public.user_boards for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update on public.user_boards to authenticated;
