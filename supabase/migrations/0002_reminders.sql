create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint text not null, p256dh text not null, auth text not null, unique (user_id, endpoint));
create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null, message text not null default '',
  repeat text not null check (repeat in ('once','daily','weekly','monthly')),
  label text not null, qstash_id text not null, created_at timestamptz not null default now());
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null, message text not null, delivery_key text not null unique,
  read_at timestamptz, created_at timestamptz not null default now());
do $$ declare t text; begin
  foreach t in array array['push_subscriptions','reminders','notifications'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy own_rows on public.%I for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('grant all on public.%I to service_role', t);
    execute format('create index on public.%I (user_id)', t);
  end loop;
end $$;
