alter table public.goals
  add column if not exists description text,
  add column if not exists priority text check (priority in ('low','medium','high')),
  add column if not exists status text check (status in ('not_started','in_progress','completed','paused'));
