-- Money is stored as integer piasters.
create function public.touch_row() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); new.version = old.version + 1; return new; end $$;

create table public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version int not null default 1,
  deleted_at timestamptz,
  display_name text
);
create index on public.profiles (user_id, updated_at);
create trigger touch before update on public.profiles for each row execute function public.touch_row();
alter table public.profiles enable row level security;
create policy own_rows on public.profiles for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.profiles from anon;
grant select, insert, update, delete on public.profiles to authenticated;

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version int not null default 1,
  deleted_at timestamptz,
  title text not null, category text not null check (category in ('Work','Health','Money','Growth','People')), progress int not null default 0 check (progress between 0 and 100), target date
);
create index on public.goals (user_id, updated_at);
create trigger touch before update on public.goals for each row execute function public.touch_row();
alter table public.goals enable row level security;
create policy own_rows on public.goals for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.goals from anon;
grant select, insert, update, delete on public.goals to authenticated;

create table public.habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version int not null default 1,
  deleted_at timestamptz,
  title text not null, icon text, color text, days int[] not null, start date not null, unique (user_id, id)
);
create index on public.habits (user_id, updated_at);
create trigger touch before update on public.habits for each row execute function public.touch_row();
alter table public.habits enable row level security;
create policy own_rows on public.habits for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.habits from anon;
grant select, insert, update, delete on public.habits to authenticated;

create table public.habit_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version int not null default 1,
  deleted_at timestamptz,
  habit_id uuid not null, date date not null, completed boolean not null, unique (habit_id, date), foreign key (user_id, habit_id) references public.habits (user_id, id) on delete cascade
);
create index on public.habit_completions (user_id, updated_at);
create trigger touch before update on public.habit_completions for each row execute function public.touch_row();
alter table public.habit_completions enable row level security;
create policy own_rows on public.habit_completions for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.habit_completions from anon;
grant select, insert, update, delete on public.habit_completions to authenticated;

create table public.journal_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version int not null default 1,
  deleted_at timestamptz,
  date date not null, content text not null default '', unique (user_id, date)
);
create index on public.journal_entries (user_id, updated_at);
create trigger touch before update on public.journal_entries for each row execute function public.touch_row();
alter table public.journal_entries enable row level security;
create policy own_rows on public.journal_entries for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.journal_entries from anon;
grant select, insert, update, delete on public.journal_entries to authenticated;

create table public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version int not null default 1,
  deleted_at timestamptz,
  name text not null, target bigint not null check (target > 0), unique (user_id, id)
);
create index on public.savings_goals (user_id, updated_at);
create trigger touch before update on public.savings_goals for each row execute function public.touch_row();
alter table public.savings_goals enable row level security;
create policy own_rows on public.savings_goals for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.savings_goals from anon;
grant select, insert, update, delete on public.savings_goals to authenticated;

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version int not null default 1,
  deleted_at timestamptz,
  title text not null, piasters bigint not null check (piasters > 0), kind text not null check (kind in ('income','expense','save','withdraw')), category text not null, date date not null, goal_id uuid, foreign key (user_id, goal_id) references public.savings_goals (user_id, id)
);
create index on public.transactions (user_id, updated_at);
create trigger touch before update on public.transactions for each row execute function public.touch_row();
alter table public.transactions enable row level security;
create policy own_rows on public.transactions for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.transactions from anon;
grant select, insert, update, delete on public.transactions to authenticated;

create table public.list_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version int not null default 1,
  deleted_at timestamptz,
  list text not null, title text not null, done boolean not null default false
);
create index on public.list_items (user_id, updated_at);
create trigger touch before update on public.list_items for each row execute function public.touch_row();
alter table public.list_items enable row level security;
create policy own_rows on public.list_items for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.list_items from anon;
grant select, insert, update, delete on public.list_items to authenticated;

create table public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version int not null default 1,
  deleted_at timestamptz,
  title text not null, date date not null, time text not null default '', repeat text not null default 'none' check (repeat in ('none','daily','weekly','monthly','yearly')), skip date[] not null default '{}'
);
create index on public.calendar_events (user_id, updated_at);
create trigger touch before update on public.calendar_events for each row execute function public.touch_row();
alter table public.calendar_events enable row level security;
create policy own_rows on public.calendar_events for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.calendar_events from anon;
grant select, insert, update, delete on public.calendar_events to authenticated;

create table public.user_values (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  version int not null default 1,
  deleted_at timestamptz,
  key text not null, value text not null, unique (user_id, key)
);
create index on public.user_values (user_id, updated_at);
create trigger touch before update on public.user_values for each row execute function public.touch_row();
alter table public.user_values enable row level security;
create policy own_rows on public.user_values for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
revoke all on public.user_values from anon;
grant select, insert, update, delete on public.user_values to authenticated;
