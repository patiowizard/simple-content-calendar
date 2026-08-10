# when2post

A simple content calendar, named the way When2meet is: no accounts, no invites,
just a shared, live link. Read as a table: one row per post, one post per day unless you ask for a second, dragged between days. Live for everyone with the link.

## Setup

1. Create a free project at [supabase.com](https://supabase.com).
2. In the Supabase SQL editor, run `supabase/schema.sql` from this repo.
3. Copy `.env.example` to `.env` and fill in your Supabase project's URL and anon public key (Project Settings > API).
4. `npm install`
5. `npm run dev`

## How it works

- Visiting `/` asks you to name a calendar and hands back an unguessable link, like `/yfrrfcw53v`. The name is only a label — two calendars may share one, and renaming never moves the link.
- The board is a table with the columns Day to Post, Post, Script Link, Person and Finish Video by, grouped under a floating "Week of …" caption. Weeks start on Sunday.
- Every day is already a row — type into one and it saves itself. Drag a row by its handle to move that post to another day; if the target day is taken, that day and the ones after it slide a day later until there's a gap. Nothing ever moves earlier.
- A day takes a second post through the `+` at the right of its Post cell. Only that button doubles a day; a drop never does.
- Anyone with the link sees the same board, live, via Supabase Realtime.
- Access is controlled entirely by the link — there's no login.

## Checking it works

Both scripts drive real browsers and take a base URL:

```
node verify.mjs http://localhost:5173        # name, type, link, deadline, reload, drag, duplicate, 404
node verify_sync.mjs http://localhost:5173   # two browsers: does Bob see Alice's edits?
```

## Deploy

Deployed via Vercel. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as environment variables in the Vercel project settings.
