# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

One founder-operator planning short-form video/reel content, plus a small trusted
crew of collaborators (Andres, Ranya, Karthik, Harsh, Elliot, Nathaniel in the
source document) who are assigned individual posts. Everyone works from the same
link; nobody logs in. The owner plans a few weeks out in one sitting; collaborators
open the link to see what they owe and by when.

## Product Purpose

Replace a Google Doc table that was used to delegate video production. Success is
that reassigning a post to a different day is a drag, not a copy-paste of six cell
values, and that everyone sees the same live state without a login.

## Positioning

A calendar *generator*: the landing page mints a named calendar and hands back its
own URL. Dates are fixed slots; posts are objects that move between them. The
share link is the entire access model.

## Operating Context

- The source of truth being replaced is a Google Doc table with columns
  Week / Day to Post / Post / Script Link / Person / Finish Video by.
  Screenshot: `Reference/Screenshot 2026-08-09 151933.png`.
- Weeks start on Sunday.
- Scripts live in Google Docs; the link is a handoff token, not reading material —
  it gets copied or opened, never read as text in the planning view.
- "Finish Video by" is the real deadline; "Day to Post" is a scheduling slot.
- Usage is desk-bound and often at night; the owner has explicitly asked for a
  dark interface.

## Capabilities and Constraints

- Vite + React 19 + TypeScript, `@dnd-kit`, `react-router-dom`, Supabase
  (Postgres + Realtime), static deploy on Vercel. Hand-written CSS, no Tailwind,
  no component library.
- Tables: `boards`, `weeks`, `posts`, all scoped by `board_id`. RLS is open
  read/write; holding the link is the credential.
- **A calendar is addressed by a random token, not by its name** (owner,
  2026-08-10, binding). Creating one requires a non-empty name and mints a
  ~49-bit path such as `/yfrrfcw53v`. Names are labels: they are not unique, two
  calendars may share one, and renaming never moves the link. This replaced a
  scheme where the path was a slug of the name, which forced the create form to
  refuse names already taken — and that refusal told a stranger the name existed
  while the name *was* the address. The old rule ("a refusal must not walk you
  in") is retired; there is no refusal left to harden.
- **Known and accepted, 2026-08-10: the app is not private.** The anon key ships
  in the bundle and RLS is `using (true)`, so anyone can read every board and
  every post directly through the API. The random path stops guessing through
  the UI and nothing more. Fixing it needs security-definer RPCs, revoked table
  access, and a new answer for realtime. Not scheduled.
- One post per calendar day **by default**, and a day can be given more.
  Confirmed 2026-08-09 as exactly one, replacing an earlier stacked-posts model;
  reopened by the owner 2026-08-10, which is the current rule. The distinction
  that survived the reversal is that a doubled day is always *deliberate*:
  - There are two ways to make one, both aimed at: the `+` on the day's last
    row, and dropping onto the "Add to day" pad that appears in that same slot
    while a drag is in flight (owner, 2026-08-10). A drop anywhere else on a row
    still pushes the occupied day one day later, cascading to the first free
    day, exactly as before. That was the whole advantage over the Doc and it is
    not traded away — what changed is that "put it on that day too" became
    expressible at all, not that a careless drag can now produce a stack.
  - A doubled day travels as a unit: pushed by a cascade, its posts move
    together and stay together — and, since 2026-08-10, dragged by a single
    handle on the day's first row that carries all of them. The rows below keep
    a handle of their own, so a stack can always be split back apart.
  - No cap on how many a day can hold.
  - The `+` opens a draft row on the clicker's screen only; nothing is written,
    and no other viewer sees anything, until something is typed into it.
- A post may also be **unscheduled** — parked in a pocket, a drawer pinned to the
  right of the board that is closed and near-invisible until clicked. Confirmed
  2026-08-09. The pocket is still explicitly *not* a day — it holds posts that are
  on no day at all, rather than several on one. Parking strips the date and
  nothing else, so a parked post comes back with its script, person and deadline
  intact. Scope, as decided by the owner:
  - Park and retrieve only. No creating a post in the pocket — a post is still
    born by typing on a day.
  - A parked post shows its name, a grab handle, and a delete ×, nothing more.
    Everything else it carries is still there; none of it helps you decide what
    to schedule next.
  - Desktop only, hidden below 900px. Below that width the page has no side
    margin left to hold a pinned tab, and dragging to a screen edge is a poor
    gesture on a finger. Accepted cost: parked posts sync but are not reachable
    from a phone.
  - A parked post can be deleted in place, so the pocket cannot silt up with
    dead ideas that have to be dragged back onto the calendar to be got rid of.
- Dates are computed, never stored: a rolling window of weeks from today, with a
  control to extend it. No row exists per day.
- Realtime is required: two people with the link must see each other's edits
  without reloading.

## Brand Commitments

- Name: **when2post** — lowercase `w`, digit `2`, lowercase `p`, one word. Never
  "When to Post" or "When2Post". Renamed 2026-08-10, positioned the way
  When2meet is: one job, no account, the link is the product. Live at
  https://when2post.vercel.app.
- A calendar can be renamed, and renaming changes its link — stated plainly in
  the rename dialog, because it retires every link already shared for it.
- The mark (owner, 2026-08-10): a calendar frame with a smiling face in it,
  chosen over a `:d` grin and a lotus. It stands loose beside the wordmark, never
  on a tile — it is a logo, not a control.
- Owner-pinned aesthetic (2026-08-09, binding): dark interface, gray ground,
  "green academia" — deep leafy greens as the accent family with lighter greens
  for secondary accents, a calm nighttime register.
- Owner-pinned structure (2026-08-09, binding): a tight spreadsheet-style table,
  read top-to-bottom, one header row. Explicitly *not* cards — cards were judged
  harder to scan and too white-space heavy. Week identification is floating
  grayish text attached to each week's block of rows, never its own table cell.
- Owner-pinned layout (2026-08-09, binding): the table floats, horizontally
  centered, with real breathing room above it rather than sitting flush to the
  top of the window.
- Owner-pinned convention (2026-08-09): prefer established row/cell interaction
  patterns from existing apps over invented ones.

## Evidence on Hand

- `Reference/Screenshot 2026-08-09 151933.png` — the real Google Doc being
  replaced, including real post titles and real collaborator names.
- No testimonials, metrics, pricing, or customers exist. None may be invented.

## Product Principles

1. Placement is a property of the post, not a copy-paste. Moving work must cost
   one gesture.
2. Scanability outranks expression. This is a working table; a collaborator
   should find their name and their deadline without reading.
3. The link is the product. Anything that breaks a direct link to a calendar
   breaks the whole thing.
4. Never show a URL where an action belongs.
5. Deadline state is visible without being asked for: due soon, overdue, done.

## Accessibility & Inclusion

No formal standard was set. Deadline state must not be encoded by color alone,
since due-soon and overdue are the only warnings the interface gives.
