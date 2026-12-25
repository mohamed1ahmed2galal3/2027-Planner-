alter table public.reminders
  add column kind text not null default 'custom' check (kind in ('custom','morning','evening')),
  add column zone text not null default 'UTC';
grant select on public.habits, public.habit_completions, public.calendar_events, public.user_values to service_role;
