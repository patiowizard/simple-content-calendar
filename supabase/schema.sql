-- Run this once in your Supabase project's SQL editor (Project > SQL Editor > New query).

-- `name` holds the calendar's SLUG, which is also its URL path: a board named
-- "Build To Do" is stored as 'build-to-do' and served at /build-to-do. Keeping
-- the slug in this existing column is what let named links ship without a
-- migration on a database that was already live.
-- `title` holds what the person actually typed, verbatim ("mikes videos" stays
-- lowercase, "Build To Do" keeps its caps). The slug can't carry that back —
-- it's lowercased — so the display name is stored separately. Boards created
-- before this column exists have title = null and fall back to a title-cased
-- rendering of the slug.
create table boards (
  id uuid primary key default gen_random_uuid(),
  name text default '',
  title text,
  created_at timestamptz not null default now()
);

-- Migrations for an existing database:
-- alter table boards add column if not exists title text;
-- alter table posts alter column post_date drop not null;
-- alter publication supabase_realtime add table boards;

-- Optional but recommended. The app already refuses a name it can see is taken,
-- but only the database can refuse two people claiming one name in the same
-- instant. Safe to run on an existing project; boards created before names
-- existed have name = '' and are excluded.
create unique index if not exists boards_name_unique
  on boards (name)
  where name <> '';

create table weeks (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references boards(id) on delete cascade,
  start_date date not null,
  label text default '',
  unique (board_id, start_date)
);

-- `post_date` is nullable, and null is load-bearing: it means the post is
-- unscheduled — parked in the pocket, keeping every other field, waiting for a
-- day. It is the only marker for that state; there is no separate flag column.
-- `position` orders the posts that share a day. A day usually has one, which is
-- why almost every row here is 0; a second is added deliberately through the
-- row's `+` and lands on the end. While a post is parked it carries its park
-- order instead, and is reset to 0 on the way back out — safe because a drop
-- empties the day it lands on before landing.
create table posts (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references boards(id) on delete cascade,
  post_date date,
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
-- `boards` is in here because renaming a calendar changes its URL: without the
-- echo, everyone else keeps the old title on screen and their copy-link button
-- goes on handing out a path that no longer resolves.
alter publication supabase_realtime add table posts;
alter publication supabase_realtime add table weeks;
alter publication supabase_realtime add table boards;
