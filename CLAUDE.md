# Content Calendar

A shareable content calendar that replaced a Google Doc table used to delegate video/reel production. The Doc's columns — Week, Day to Post, Post, Script Link, Person, Finish Video by — are the spec. Its core failure was that moving a post to a different day meant copy-pasting cell contents around, so the whole point here is: **dates are fixed slots, posts are objects you drag between them.**

Live: https://simple-content-calendar.vercel.app
Repo: https://github.com/patiowizard/simple-content-calendar
Original Doc screenshot: `Reference/Screenshot 2026-08-09 151933.png`

## Stack

Vite + React 19 + TypeScript, `@dnd-kit` for dragging, `react-router-dom` for routing, Supabase (Postgres + Realtime) for storage and live sync, deployed as a static site on Vercel. Plain hand-written CSS in `src/index.css` — no Tailwind, no component library.

## Layout

```
src/
  pages/Landing.tsx      "/"            — Create new calendar button
  pages/Board.tsx        "/c/:boardId"  — one calendar, 404 message if missing
  components/
    CalendarBoard.tsx    week groups + DndContext + drag-end handler
    DateSlot.tsx         one droppable calendar day
    PostCard.tsx         the draggable post object
    ScriptLinkField.tsx  copy/open/edit buttons, never shows the raw URL
    FinishByField.tsx    date picker + DONE toggle + due-date coloring
  hooks/
    usePosts.ts          load + realtime subscribe + mutations for one board
    useWeeks.ts          custom week labels for one board
    useSyncedField.ts    local text state that accepts remote updates safely
  lib/
    supabase.ts          client init from VITE_ env vars
    dates.ts             date math, formatting, dueStatus
  types.ts               Board / Week / Post
supabase/schema.sql      run once in the Supabase SQL editor
verify.mjs               Playwright: single-user end-to-end
verify_sync.mjs          Playwright: two browsers, live sync
```

## Data model

Three tables, all scoped by `board_id`: `boards`, `weeks`, `posts`. Full DDL in `supabase/schema.sql`.

A post's placement is just `post_date` (a date) plus `position` (an int for stacking several posts on one day). Dragging a card is a one-field update.

## Design decisions and why

**Access is the link, nothing else.** No login, no accounts. A board's UUID *is* the credential — RLS policies allow open read/write and the unguessable id gates entry. Chosen deliberately for simplicity on a small trusted team. The tradeoff: a leaked link can't be revoked without migrating that board's rows to a new id.

**It's a calendar *generator*, not one calendar.** The landing page mints a new board and hands you its own URL, so you can run several independent calendars and share each separately. No list of past boards exists — you keep track of your own links.

**Dates are computed, never stored.** The board renders a rolling window of weeks from today (`buildWeekGroups`), with a button to extend further out. There is no row per day. A `weeks` row only appears when someone gives a week a custom label; otherwise the label falls back to "Week N". This avoids pre-seeding thousands of date rows for a calendar that runs forever.

**The anon key is public on purpose.** `VITE_`-prefixed vars are compiled into the client bundle. That's correct here — Supabase anon keys are designed to be public, and security comes from RLS plus the unguessable board id, not from hiding the key. Vercel will warn about this; the warning is expected.

**Only the six-dot handle starts a drag.** The dnd listeners live on `.drag-handle`, not on the card. If the whole card were draggable, clicking into a text field to type would start a drag instead.

**Collision detection is `pointerWithin`, not the default.** dnd-kit defaults to matching the *dragged card's rectangle* against droppables. Post cards are tall, so a card would overlap several date rows at once and land a day below where you aimed. `pointerWithin` makes it drop on the date the cursor is actually over. Don't revert this.

**The script link never renders as a URL.** Empty state is an input; once filled it collapses to copy / open / edit buttons. This was an explicit product requirement — the link text is noise in a planning view.

**Due-date coloring lives on `finish_by`, not `post_date`.** Yellow when due today or tomorrow, red when overdue, nothing once `is_done` is true. `post_date` is a scheduling slot, not a deadline, so coloring it would be meaningless. See `dueStatus()` in `lib/dates.ts`.

**Mutations are optimistic.** Handlers in `usePosts` update local state first, then write to Supabase; the realtime echo reconciles. Keeps typing and dragging responsive.

## Gotchas that will bite you

**Editable text fields need `useSyncedField`.** A plain `useState(post.title)` never re-syncs, so a teammate's edit updates the database but never appears on your screen — the shared-link promise silently breaks. A plain `value={post.title}` is worse: it yanks text away mid-sentence. `useSyncedField` pulls in remote changes *except* while the field has focus. Use it for any new editable text field.

**Never put an unconditional `autoFocus` on a synced field.** An empty field sitting on a second viewer's screen will grab focus, which permanently wedges the focus guard shut and blocks every incoming update to it. `ScriptLinkField` tracks `grabFocus` so it only autofocuses when *that* user clicked Edit.

**`vercel.json` holds a catch-all SPA rewrite.** Without it, opening a shared `/c/:boardId` link directly returns 404 — which kills the entire point of the app. Don't remove it.

**Node is not on PATH in this environment.** Prefix commands: PowerShell `$env:PATH = "$env:ProgramFiles\nodejs;$env:APPDATA\npm;" + $env:PATH`, or bash `export PATH="/c/Program Files/nodejs:$PATH"`.

**Do not pipe values into `vercel env add` from PowerShell.** It prepends a `U+FEFF` byte-order mark to the value. A BOM in the Supabase key makes the browser throw while building the `Authorization` header, so requests die before any network call and the UI fails completely silently. Use bash: `printf '%s' "$VALUE" | vercel env add NAME production`.

## Working on it

```
npm run dev      # localhost:5173, reads .env
npm run build    # tsc -b && vite build
```

`.env` needs `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (see `.env.example`). It's gitignored.

**Verify with real browsers, not curl.** Every bug that mattered here — the silent header failure, non-syncing text edits, the focus deadlock, the off-by-one drop — was invisible to HTTP-level checks and only showed up driving actual browsers:

```
node verify.mjs http://localhost:5173        # create, add, type, link, reload, drag
node verify_sync.mjs http://localhost:5173   # two browsers: does Bob see Alice's edits?
```

Both take a base URL, so run them against production after deploying.

## Deploying

```
vercel --prod
```

Vercel is **not** connected to GitHub, so pushing does not deploy — that needs the Vercel GitHub App authorized for `patiowizard`. Until then, deploys are manual. Env vars are already set on Vercel for production, preview, and development.
