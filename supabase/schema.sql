-- Run this once in your Supabase project's SQL editor (Project > SQL Editor > New query).

create table boards (
  id uuid primary key default gen_random_uuid(),
  name text default '',
  created_at timestamptz not null default now()
);

create table weeks (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references boards(id) on delete cascade,
  start_date date not null,
  label text default '',
  unique (board_id, start_date)
);

create table posts (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references boards(id) on delete cascade,
  post_date date not null,
  position int not null default 0,
  title text default '',
  script_link text,
  person text default '',
  finish_by date,
  is_done boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Open read/write via the public anon key. Access is controlled by knowing a
-- board's link (its uuid), not by login — matches the "just the link" model.
alter table boards enable row level security;
alter table weeks enable row level security;
alter table posts enable row level security;

create policy "public rw boards" on boards for all using (true) with check (true);
create policy "public rw weeks" on weeks for all using (true) with check (true);
create policy "public rw posts" on posts for all using (true) with check (true);

-- Enable realtime so drag/edit changes push live to every open browser.
alter publication supabase_realtime add table posts;
alter publication supabase_realtime add table weeks;
