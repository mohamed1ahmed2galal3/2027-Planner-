alter table public.list_items add column if not exists url text, add column if not exists priority text, add column if not exists sort_order int;
alter table public.calendar_events add column if not exists end_time text, add column if not exists until date;
