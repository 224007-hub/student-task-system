-- =====================================================================
-- Adds an optional due date to tasks.
-- Run this once in Supabase Dashboard > SQL Editor (after the first file).
-- =====================================================================

alter table public.tasks
  add column if not exists due_date date;

-- Speeds up "my tasks ordered by due date"
create index if not exists tasks_user_id_due_date_idx
  on public.tasks (user_id, due_date);
