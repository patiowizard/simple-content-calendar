# Simple Content Calendar

A tiny shareable content calendar. Fixed dates, draggable post cards, live sync for everyone with the link.

## Setup

1. Create a free project at [supabase.com](https://supabase.com).
2. In the Supabase SQL editor, run `supabase/schema.sql` from this repo.
3. Copy `.env.example` to `.env` and fill in your Supabase project's URL and anon public key (Project Settings > API).
4. `npm install`
5. `npm run dev`

## How it works

- Visiting `/` lets you create a new calendar, which gives you a unique link at `/c/<id>`.
- Anyone with that link sees the same board, live — drag a card to a new date, edit a field, and it updates for everyone else looking at it (via Supabase Realtime).
- Access is controlled entirely by the link itself (the board id is unguessable) — there's no login.

## Deploy

Deployed via Vercel. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as environment variables in the Vercel project settings.
