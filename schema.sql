create table weekly_focus (
  id uuid primary key default gen_random_uuid(),
  focus_text text not null,
  week_start date not null unique,
  created_at timestamptz default now()
);

create table daily_log (
  id uuid primary key default gen_random_uuid(),
  log_text text not null,
  log_date date not null unique,
  created_at timestamptz default now()
);

alter table weekly_focus enable row level security;
alter table daily_log enable row level security;

create policy "public read write weekly_focus" on weekly_focus for all to anon using (true) with check (true);
create policy "public read write daily_log" on daily_log for all to anon using (true) with check (true);
