-- =====================================================================
-- Student Task Web App - database schema + security
-- Run this once in Supabase Dashboard > SQL Editor (or `supabase db push`).
-- =====================================================================

-- 1. Tasks table ------------------------------------------------------
create table if not exists public.tasks (
  id          uuid        primary key default gen_random_uuid(),
  user_id     uuid        not null references auth.users (id) on delete cascade,
  title       text        not null check (char_length(title) between 1 and 100),
  completed   boolean     not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Fast "my tasks, newest first" query
create index if not exists tasks_user_id_created_at_idx
  on public.tasks (user_id, created_at desc);

-- 2. Row Level Security ------------------------------------------------
-- READ : a signed-in student can read ONLY rows where user_id = their UID.
-- WRITE: no policy + privileges revoked => the browser can never insert,
--        update or delete directly. All writes go through the Edge
--        Functions, which verify the user and check ownership first.
alter table public.tasks enable row level security;

drop policy if exists "Students can read their own tasks" on public.tasks;
create policy "Students can read their own tasks"
  on public.tasks
  for select
  to authenticated
  using ( (select auth.uid()) = user_id );

revoke insert, update, delete on public.tasks from anon, authenticated;
revoke select on public.tasks from anon;
grant  select on public.tasks to authenticated;

-- 3. Realtime ------------------------------------------------------------
-- Lets the dashboard update live. Realtime respects the RLS policy above.
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'tasks'
  ) then
    alter publication supabase_realtime add table public.tasks;
  end if;
end $$;
