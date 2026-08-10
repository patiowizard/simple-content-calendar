# when2post

A shareable content calendar that replaced a Google Doc table used to delegate video/reel production. The Doc's columns — Week, Day to Post, Post, Script Link, Person, Finish Video by — are the spec. Its core failure was that moving a post to a different day meant copy-pasting cell contents around, so the whole point here is: **dates are fixed slots, posts are objects you drag between them.**

**The product name is `when2post`** — lowercase `w`, digit `2`, lowercase `p`, one word, no capitals, in every user-visible position (landing `<h1>`, board banner, `<title>`). Not "When to Post", not "When2Post". Prose *about* it stays sentence case ("a simple content calendar"). Positioned the way When2meet is: one job, no account, the link is the product.

Live: https://when2post.vercel.app
Repo: https://github.com/patiowizard/simple-content-calendar (repo name not renamed)
Original Doc screenshot: `Reference/Screenshot 2026-08-09 151933.png`

`PRODUCT.md` holds durable product truth (users, constraints, owner-pinned decisions). `DESIGN.md` holds the visual system. Read those before changing what the thing *is* or what it *looks like*; read this file before changing how it works.

## Stack

Vite + React 19 + TypeScript, `@dnd-kit` for dragging, `react-router-dom` for routing, Supabase (Postgres + Realtime) for storage and live sync, deployed as a static site on Vercel. Plain hand-written CSS in `src/index.css` — no Tailwind, no component library. Two self-hosted webfonts in `public/fonts` (latin subsets, ~72 KB total, `@font-face` at the top of `index.css`): Baskervville for display (page title, week captions) and Archivo — variable, one file covers 400–600 — for the table's data and its tabular figures. Self-hosted rather than CDN-linked because a blocked or cold font request would drop the whole table back to the platform sans, and the data *is* the page.

## Layout

```
src/
  pages/Landing.tsx      "/"           — name box; creating mints a random link
  pages/Board.tsx        "/:token"     — one calendar, addressed by its random token
  components/
    Banner.tsx           the product line: wordmark home + "Create new calendar"
    CalendarBoard.tsx    banner + masthead + the table + DndContext + DragOverlay
    RenameDialog.tsx     rename a calendar; the link never moves
    DayRow.tsx           one post = one <tr>; a bare day gets one too; JoinPad
    WeekCaption.tsx      the floating "Week of August 9th" group header
    Pocket.tsx           the unscheduled drawer, pinned right; its own droppable
    ScriptLinkField.tsx  copy/open/edit buttons, never shows the raw URL
    FinishByField.tsx    done checkbox + date trigger + due state in words
    icons.tsx            the entire icon set, one 16-unit grid, 1.4 stroke
  hooks/
    useBoard.ts          resolve one board from the path + keep its title live
    usePosts.ts          load + realtime subscribe + mutations for one board
    useWeeks.ts          per-week theme notes for one board
    useSyncedField.ts    local text state that accepts remote updates safely
  lib/
    boards.ts            createBoard / renameBoard / cleanTitle
    supabase.ts          client init from VITE_ env vars
    dates.ts             date math, formatting, dueStatus
    shift.ts             planPushDown — what a drop does, before it does it
    links.ts             newBoardToken — the random path a calendar lives at
  index.css              the whole design system, tokens at :root
  types.ts               Board / Week / Post
index.html               direction contract comment + the display webfont
supabase/schema.sql      run once in the Supabase SQL editor
verify.mjs               Playwright: single-user end-to-end
verify_sync.mjs          Playwright: two browsers, live sync
.impeccable/             design review screenshots and the capture script
```

## Data model

Three tables, all scoped by `board_id`: `boards`, `weeks`, `posts`. Full DDL in `supabase/schema.sql`.

`boards.name` **holds the URL path**, and `boards.title` holds the display name. The column is badly named for what it now does and keeps the name anyway, because renaming it would be a migration for a comment's worth of clarity.

**The path is a random token and has nothing to do with the title** (`newBoardToken` in `lib/links.ts`, 10 characters over a 30-character alphabet, about 49 bits). It used to be a slug of what you typed — "Build To Do" lived at `/build-to-do` — and that made the create form an oracle: two people can want the same name, so the form had to refuse the second one, which told a stranger the name existed, and the name *was* the address. The refusal was carefully written not to link you in and it didn't need to; it named the door, and the door had no lock. Changing this needed no migration precisely because `name` was already just "the string in the path" — it stopped being derived from the title and started being minted.

A post's placement is just `post_date`; dragging a row is a one-field update.

**`post_date` is nullable, and null means unscheduled** — the post is parked in the pocket. That is the entire marker: no flag column to keep in step, no sentinel date to leak into `lib/dates.ts` looking real. It is also the one thing here that *did* justify a migration on the live database, because `alter column post_date drop not null` is one line, rewrites no data, and reverses instantly — not the same animal as adding a column and rewriting the URL scheme. If parked posts ever revert on reload, that migration didn't run: `updatePost` ignores the PostgREST error, so a `not null` rejection looks exactly like success until you refresh.

**A date narrows a post down but is not a key.** A day usually holds one post and can hold more, so anything editing an existing post identifies it by `posts.id`. `setField(date, patch)` survives for exactly one case — the day with no post yet, which has no id to name — and `CalendarBoard` only ever calls it for that. Reaching for a post by its date is how you edit the wrong one of a pair.

**`posts.position` means two different things depending on whether the post has a date.** On a day it orders the posts sharing it, which is why almost every row is `0`. In the pocket it carries park order, which is what keeps everyone's list in the same sequence. Movers are renumbered from `0` on the way onto a day, because a post retrieved at position 5 would otherwise sort below posts it landed above.

That renumbering is safe **only because a push-down drop empties the day it lands on first.** The cascade takes everything off the target day before the movers arrive, so `0` has nothing to tie with — which is why `planPushDown`, and not `movePost`, assigns the numbers. The planner is the thing that knows the day was cleared; it puts them on `ShiftMove.position`, and `movePost` applies whatever the plan says and leaves every pushed row's position alone.

**The join drop lands on a day without clearing it, so it appends instead — and it is a separate path for exactly that reason.** `joinPosts` numbers its arrivals from `max(position) + 1` on the target and never goes near the planner. Routing it through `planPushDown`, or giving it a `0`, breaks this immediately and quietly: two posts on one position, ordered by the `id` tiebreak in `byStackOrder`, which is stable but arbitrary — so both viewers agree on an order neither of them chose. Locally it looks right, because the client that did the drop already has them in the order it wrote. It only shows up on a reload or on someone else's screen, which is why `verify.mjs` reloads before asserting a joined day's order and `verify_sync.mjs` compares the two browsers.

## Design decisions and why

**Access is the link, nothing else.** No login, no accounts. Holding a calendar's link *is* the credential: RLS allows open read/write and the path gates entry. Deliberate, for a small trusted team — but read the exposure note below before assuming it is private.

**The path is unguessable, and that is the whole reason it is random.** It carries no meaning on purpose. A path you can derive from a name is a path you can derive from a guess, and the only thing standing between a guess and someone's board was a form politely declining to confirm it.

**Known exposure: the anon key can read everything.** `VITE_`-prefixed vars compile into the client bundle, so the anon key is public by design — and RLS is `using (true)` on all three tables. Anyone who opens the console on the deployed site can run `supabase.from('boards').select('*')` and get every calendar, then every post on every one of them. The random path defeats guessing through the UI; it does nothing about this. Closing it properly means revoking direct table access and routing every read through `security definer` functions that take the token — which also breaks realtime, since subscriptions run under RLS. Accepted knowingly, 2026-08-10. Do not describe this app as private.

**Renaming a calendar changes the name and nothing else.** The link is a token, so a rename can no longer retire links other people are holding — the dialog's warning, and the redirect that used to walk other viewers to the new path, are both gone. It stays a dialog rather than an inline field because the title is shared state, and an inline field would need `useSyncedField` plus a focus guard to be safe; a dialog is local to whoever opened it, which is also what makes its `autoFocus` legal. The pencil hangs off `.masthead__line`, not off the title: `.masthead__title` is the "click somewhere neutral to blur a field" target in every verify script, and making the heading itself open a dialog breaks that everywhere at once.

**A rename is optimistic, and it has to be.** `useBoard` returns `applyRename` alongside the board, threaded down to `RenameDialog` as `onRenamed`. This is not ceremony: the rename used to navigate, and the navigation is what re-read the row and put the new name on screen. Without it the renamer sits looking at the old title until the echo returns — and with `boards` missing from the realtime publication, until they reload. That regression shipped for about ten minutes and `verify.mjs` caught it.

**Other viewers follow a rename through realtime.** `useBoard` subscribes to `postgres_changes` on `boards` filtered by id, which is why `boards` is in the publication alongside `posts` and `weeks`. If a rename works for the renamer and reaches nobody else, `alter publication supabase_realtime add table boards;` hasn't been run on that database.

**The landing page is one screen with one action, and below the logo it has exactly one type size.** Lockup, one line of what it is, one line of what it costs you, one field, one button, then the example strip. It reads as two faces and two sizes total. That is the fix for what it was: a mark floating alone over a 39px serif title, a 15px lede, 13.5px dotted facts, a 12px uppercase form label and a 13.5px slug hint — five sizes in two faces, each with its own margin, which is what made the spacing look arbitrary rather than the spacing itself. `.landing__lede` and `.landing__facts` are the same body step separated by ink alone. Don't reintroduce a size to make one line feel more important; change its colour.

**The logo is one object.** `.lockup` is the mark and the wordmark on a line with an 11px gap — smaller than the space either would need alone, which is what makes them read as one mark rather than two things near each other. The mark stands loose and never on a tile: a filled tile made it read as an app icon dropped onto the page. It carries a `translateY` in both places it appears (4px on the landing page, 1px in the banner) because "when2post" is all lowercase with a descender, so the line box's centre sits well below the letters' own optical middle; centring on the box puts the mark visibly above the word. Change the wordmark's size and that nudge has to be re-eyeballed.

**The example strip is the board, not a table.** It is drawn in the board's own idioms — the forest header band, the floating serif week caption, the recessed two-half day spine, a banded second row, a rust due date and a DONE flag — because the point is to show the thing you are about to get. Its columns are proportional rather than the board's fixed pixels: it is a 600px plate showing a 970px table, and the shape is what carries. It bleeds through the plate's padding to both edges (which is why `.landing__plate` has no bottom padding and keeps `overflow: hidden`) and fades out at the bottom, so it stays a glimpse instead of a second subject competing with the form. **The rows are invented and labelled as an example** — this page is public, and the real crew's names on it would read as a live board.

**There is no slug preview on the landing page.** "Your link will be /x" was a fourth line of copy explaining something the button does anyway, and it cost a type size. `.landing__slug` still exists, because the 404 plate and the rename dialog both quote a path — those are places where the path is the subject.

**"Create calendar and copy link" copies after it inserts, and that is a downgrade it had to take.** The link used to be knowable before the write, because it was the name — so the copy could happen inside the click's own task, where clipboard permission is unconditional. A minted token only exists once the insert returns, so the copy now necessarily crosses an `await`, and Safari may refuse it there. It is wrapped in try/catch: that costs the copy, never the calendar, and the board's own copy pill is the recovery.

**Two calendars may have the same name, and the form never says otherwise.** There is no uniqueness rule on a title, so there is no refusal, so there is nothing to learn by trying one. "Is this name taken" is not a question the server answers any more. This replaces the old requirement that a refusal must not link you in — that rule was solving the wrong half of the problem.

**One post per day by default, and a second only if you ask for it.** The owner pinned "exactly one" on 2026-08-09 and reopened it on 2026-08-10; the rule is that a doubled day is always *deliberate*. There are two ways to make one, and both are things you have to aim at: the `+` on the day's last row, and dropping onto the join pad that appears in that same slot while a drag is in flight. A drop anywhere else on a row still pushes and never doubles anything — a careless drag cannot produce a stack. `postsByDate` in `CalendarBoard` orders each day with `byStackOrder` from `lib/shift.ts`, the same comparator the cascade uses, because a day's order is shared state and cannot come out of whatever sequence the realtime channel delivered.

**The day is the unit that drags, once there is more than one post on it.** The cascade always treated a day as a single object — it pushes a day's posts together and keeps them together — and the handles now say the same thing. A doubled day's first row carries the *day's* handle: a heavier mark with the count on it, which hands `planPushDown` every id on that date. Hovering it tints every row it would take (`day-row--stack-hint`), because otherwise "this moves both" is a fact you only discover after committing to the drag.

The rows below keep an ordinary handle that moves only their own post. That is not a leftover: without it, doubling a day is a one-way door, and the only way to split a stack would be parking the whole thing and retrieving the posts one at a time.

The ids travel in the draggable's `data` payload, never inferred from `active.id` — that is one post even when the handle means five. `handleDragEnd`, the pocket branch and the live preview all read the list off the payload.

**The `+` opens a draft, not a row.** Clicking it writes nothing and shows nothing on anyone else's board; it adds a local row on the clicker's screen that becomes a real post on the first thing typed into it. Blur it empty or press Escape and it evaporates. That keeps "rows are created lazily by typing" true, and it is also what makes the draft's `autoFocus` legal — a row that exists on one screen can never fire the focus grab described under `useSyncedField` below. When it does commit, `addPost` mints the row's uuid client-side so the swap happens in one render; a server-generated id would mean a 200ms hole in the table or the draft and the real row on screen together.

**Dropping onto an occupied day inserts and pushes; it does not swap.** Everything on that day moves one day later, its neighbour after that, until the run reaches a day with nothing on it. Nothing ever moves earlier. Swap was the original rule and it was wrong: deciding Tuesday's post now goes out Wednesday shouldn't fling Wednesday's post back to Tuesday, it should slide the rest of the week along. See `planPushDown` in `lib/shift.ts`.

**The unit the cascade moves is the day, not the post.** A day holding two posts contributes both to the run, and they arrive on the next day still together. Emptying only part of a day would leave the drop landing on top of what stayed behind.

Two other properties of that function are load-bearing. It lifts the mover out *before* it measures anything, which is what makes an upward drag terminate where it should — the day the mover vacates becomes the gap that absorbs the run, so nothing below the origin moves. And it emits its moves bottom-up, furthest day first, so a day is always empty before anything lands on it. Posts sharing a day share a date, of course; what the ordering rules out is one day's post briefly landing on another day's, which every other viewer would see.

**Dropping onto the join pad lands *on* the day instead, and that is the only exception.** While a drag is in flight every other posted day grows a pad in the `+`'s slot reading "Add to day"; a drop there sets the movers' date and pushes nothing at all. Everywhere else on the row still inserts and cascades. The pad is armed for the whole drag rather than revealed on approach, for the same reason the pocket is: a target you have to already know about is not a target. It is never offered on the day the drag came off, where joining would be a no-op.

Four things about it will bite.

**The pad's droppable must be a component of its own** (`JoinPad` in `DayRow.tsx`), not another `useDroppable` in `DayRow`. Its id has to be the date, because the date is what the drop means — but `DayRow` runs once per *row*, so on a doubled day both rows would register `${date}#join`, and the row rendering no pad would register it with a null node and therefore no rectangle. `pointerWithin` matches rectangles, so the pad silently becomes unhittable and the drop falls through to the row underneath and pushes, which looks like a legal outcome. Mounting the hook only where the pad renders keeps the id and the node together.

**`DndContext` needs `measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}`.** The pads do not exist until a drag starts, and dnd-kit's default measures droppables once at that moment — so they register with no rectangle, with exactly the same silent symptom as above.

**Collision detection is a wrapper around `pointerWithin`, not `pointerWithin` itself.** The pad sits inside the row's own droppable, so both report a hit and the row can win. `collide` in `CalendarBoard` returns the join hit alone whenever there is one. The base is still `pointerWithin` — see the note further down about not reverting to dnd-kit's rect default.

**Its preview is an outline round the whole day, never the insertion seam.** They are opposite verbs: a seam is a line *between* two days, a join is a post going *into* one. `overDate` and `overJoin` are set from the same `onDragOver` and clear each other, so the two previews can never show at once. `.day-row--joining` goes on every row of the target and brackets the day top and bottom off the row's existing `day-row--day-*` class, the same device the today bracket uses.

**A gap in the calendar is content.** A Wednesday with no post is a deliberate rest day, not a slot to be closed. This is why the cascade only ever pushes later and never compacts: a list-reorder model would re-flow every post between source and target and quietly delete a rhythm someone chose.

**The cascade is written sequentially, one field at a time.** Both obvious optimisations are wrong. `Promise.all` fires the updates together, so another viewer's realtime feed can briefly show two posts landed on one date, where `postByDate`'s lowest-position tiebreak hides one of them until the rest arrives. A batched `upsert` is one round trip but writes the dragging client's whole snapshot of every row it touches — a teammate mid-sentence in a Post title on one of those days watches their keystrokes revert. Patch `post_date` and nothing else. There is no transaction behind PostgREST, so a browser dying mid-cascade leaves a partial shift; the fix, if runs ever get long, is a Postgres function called through `supabase.rpc()`. Not worth a migration on a live database while runs are one to three rows.

**The pocket is not a day.** A post in it is on no day at all, which is a different thing from several posts on one day. `Pocket.tsx` sits at `z-index: 5`, one above the document's previous ceiling (`.person-full` at 4) and well under dnd-kit's portalled overlay. Four things about it are load-bearing:

**It hangs off the table, not the window.** `.pocket` is a zero-width rail absolutely positioned on `.sheet`'s right edge — which is the only reason `.sheet` carries `position: relative` — holding a `position: sticky` dock. Rail plus sticky dock is what makes it follow the scroll *and* stop when the table stops; `position: fixed` was the first attempt and it kept travelling over the footer and the page margin, reading as browser furniture rather than part of the board. **It is ruled to the table's own grid, and the numbers are load-bearing.** The rail starts at `calc(var(--head-h) - 1px)` and the dock sticks at the same offset, so the pocket's top border lands *on* the header's bottom rule and continues it out past the plate. That one pixel is what lets everything below line up: the closed tab is `51px` (the week caption's 50px band plus that shared rule), `.pocket__head` is `50px` so the word "Unscheduled" sits level with "Week of August 9th" and shares its lower rule, and each `.pocket-item` is `var(--row-h)` with a `--line-soft` hairline — so a parked post sits on exactly the ruling a scheduled one would, tick for tick. The list carries no padding or gap for the same reason. Change any one of those and the panel stops agreeing with the table beside it.

**Every state grows rightward from the plate edge, and slides back only under duress.** The tab, the armed strip and the open panel all sit flush to the table with no left border and square left corners. The page is a fixed 970px column centred in the window, so the ground to the right of the plate is `50vw - 443px`; each state's `margin-left` is `min(0px, available - its own width)`, which is zero whenever it fits and otherwise exactly the shortfall. That slides the surface back over the table by the least amount that keeps the document off a horizontal scrollbar, with no breakpoint where the drawer suddenly opens the other way. Changing the panel's width means changing the `687px` in that expression (`244 + 443`).

**The rail is `pointer-events: none`, and only the painted surfaces take events.** It overlaps the strip of margin the row-clear × lives in, and without that the × would stop taking clicks. Note the tab does still cover the outer half of the × on whichever rows it happens to float over while scrolled — the inner half stays clickable, and the × is hover-revealed so at most one is visible at a time.

It renders **inside `<DndContext>` and inside `.sheet`, as a sibling of `.sheet__scroll`**. Outside the context it silently never receives a drop; inside `.sheet__scroll` the narrow-screen horizontal scroller would carry it sideways with the table.

It **arms itself while a drag is in flight**. Collision detection is `pointerWithin`, which tests the cursor against a droppable's real rectangle, and a closed pocket is a 26px sliver — a target you'd have to aim at rather than throw at. `.pocket--armed` widens it and names it the moment `draggingId` goes non-null. Don't make the closed state narrower without checking you can still hit it. For the same reason the droppable ref lives on the tab or the panel, whichever is rendered, and never on the rail: the rail is zero-width, so a ref there would measure to nothing and no drop would ever land.

**Parking never touches `planPushDown`.** `handleDragEnd` branches on `over.data.current?.type` before anything else, because there is no day involved and therefore no cascade to plan. Retrieval, the other direction, *is* an ordinary push-down and goes through the planner like every other drop — that is deliberate, and it is why droppables now carry a typed `data` payload instead of the handler inferring meaning from the shape of an id.

**A parked post shows its name, a handle and a delete ×, nothing else,** and the name is plain text rather than an input. That is what lets a teammate's edit appear with no focus-guard machinery: it just re-renders from the realtime echo. Turning it into a field means reading the `useSyncedField` rules below first.

The two controls on that row are revealed differently on purpose. The grip is always visible, because dragging back out is the entire point of the drawer and a hidden handle wouldn't advertise it; the × waits for hover, like the clear × on a day row, because it is the one unrecoverable act in here. The panel's own header button is an **arrow**, not a cross — the panel is being pushed back to the edge it came out of, and a second cross up there would read as "delete all of this".

**A cascade can run off the end of the rendered window.** `handleDragEnd` compares the plan's `freeDay` against the last rendered date and widens `weekCount` if it fell past it, or the pushed post would appear to vanish rather than move.

**Rows are created lazily by typing, and a day starts by being named.** There is no "add day" button — every day is always a row, and the only `+` on a row is the one that gives that day a second post. `setField(date, patch)` inserts the day's first post if it doesn't exist; `usePosts` keeps an in-flight map keyed by date so two fields committed milliseconds apart on the same empty day can't insert two rows.

A day with **no** post renders only its Post cell — script, person, finish and the action gutter are empty `<td>`s. That is deliberate on two counts: it gives every blank row one visual treatment instead of four competing ones, and it closes the path where clicking the done checkbox on a blank day minted a titleless post nobody meant to create. Don't re-enable those cells without solving both. A draft row is in exactly that state and gets exactly that treatment — which is also why `addPost` needs no in-flight guard: a draft has one field to commit and cannot race itself.

**It's a table, not cards.** Cards were the first build and were rejected: harder to scan, too much white space. The Doc's column order is the reading order. Don't reintroduce a card.

**The week label is a floating group header, not a cell.** A seven-row-tall merged "Week" cell holding two words was the worst thing about the Doc. `WeekCaption` renders inside a full-width `<tr class="week-head">` — the Linear/Notion group-header pattern. Don't turn it back into a column.

**The caption's leader runs under the text, not between it.** The caption is one short line over a very wide block, and the empty plate to its right was the widest unstructured space on the page. `.week-rule` fills it with a dotted contents-list leader — dotted so it can never be read as one of the grid's own hairlines. It is drawn *beneath* the whole caption: `.week-of` and `.week-note` are painted in `--plate` and punch opaque holes in it. That is the only reason the line stays unbroken on a week with no theme, where the "Add a theme" ghost is transparent until hovered and covers its stretch of the line only once it appears. Three things hold it up. The heading's background has to reach into the caption's own left padding (`margin-left: -14px` plus a matching `padding-left`) or dots show in the gutter before the W. Both text elements need `z-index: 1`, because they and the rule are all positioned and DOM order would otherwise paint the dots straight through the words. And `.week-note:hover` composites `--sage-wash` over an opaque `--plate` through `background-image` instead of setting it as `background`, since the wash is translucent and would let the leader show through the tint. The rule's own box is an empty flex item, whose synthesized baseline is its bottom margin edge — so under the caption's `align-items: baseline` it sits on the text baseline and adds no height. The painted line is its `::after`, free to run 100vw back to the left because `.week-caption` clips it.

**The week caption's vertical padding is symmetric, and identical on every week.** It ran 19px over 9px with a 14px override on the first week, which on every other week put the boundary rule at the top of a band of dead space — the caption looked like it was wearing a forehead. One line of text between two rules belongs in the middle of them.

**Dates are computed, never stored.** A rolling window of weeks from today (`buildWeekGroups`), with a button to extend. No row per day. A `weeks` row appears only when someone writes a theme note for that week.

**Sunday starts the week.** `startOfWeek` in `lib/dates.ts`.

**The anon key is public on purpose.** `VITE_`-prefixed vars compile into the client bundle. Supabase anon keys are designed to be public. Vercel will warn; the warning is expected. What is *not* fine is what open RLS lets that public key do — see the exposure note under Design decisions.

**Only the six-dot handle starts a drag.** The dnd listeners live on `.day-grip`, never on the row. If the row were draggable, clicking into a cell to type would start a drag instead. The day handle (`.day-grip--stack`) is the same 24×28 box in the same place — it has to cover the column rule identically, and it is centred on a seam that growing it would push it off. What tells the two apart is the mark: a second card edge behind it and the count. Carry the meaning in the mark, not in the footprint.

**The Day column is a spine, not a cell.** `.cell--day` is one recessed `--ground-sunk` surface split by a hairline into a narrow weekday half and a wider date half, each centred, both set in the column header's own uppercase Archivo. It never bands with the rows, never lifts on hover, and — critically — never ghosts out when a post is dragged: `.day-row--dragging` and `.day-row--settled` both exclude `.cell--day`. The date is the ladder, not the cargo. When the whole row dimmed together, grabbing a post looked like grabbing its date, and the only move that seemed available was replacing one with the other.

`--wd-w` sets the weekday half. Everything past three tracked letters belongs to the date, and the slack that leaves at the cell's right edge is the clearance the drag handle needs — narrow `--wd-w` and the handle starts crowding the date.

**A day writes its date once, however many posts hang on it.** The second row of a doubled day renders no weekday/date and no TODAY tag, and the rows before the day's last drop the spine's own bottom rule (`border-bottom-color: transparent`, so the cell's recessed fill shows through) — one rung per day, while the cells beside it keep their hairline and stay separate posts. Every row carries exactly one `day-row--day-{solo,top,mid,end}` class saying where it sits in its day, and that one class drives both the spine and the today bracket. It replaced a pair of first/last booleans on purpose: mutually exclusive classes keep these rules out of a specificity fight with the drag states, since `box-shadow` doesn't merge and the states below have to keep winning. That is also why `.day-row.day-row--insert-before` is written a class heavier than it needs to be.

**Row banding is a class, not `:nth-child`.** `.day-row--band` is computed from the day's index inside its week group. Positional CSS was correct only while every day emitted one row; a doubled day would shift the stripe of every day under it and split the pair across two bands. The pair has to share one band or it doesn't read as one day.

**The handle sits centred on the rule that closes the Day column,** and is opaque the moment it appears so it covers the line rather than letting it run through the six dots. It was tried in the page margin (unclear which row it belonged to, and it forced the page's side padding) and inside the Post cell's left run (too much dead space before the title). On a seam it is out of everyone's text and still obviously attached to its row.

**TODAY lives outside the plate, in the left page margin.** Keeping it in the cell meant sizing the Day column for a word that is true on one row out of twenty-eight, and it collided with the date. Below 900px there is no margin left, so it fills the weekday half instead — `--wd-w` wide, exactly — because on the one row where the word is true, the weekday is the part you can infer from the date. `.page`'s side padding is what clears it on the left and the clear × on the right; narrow that padding and they push the page into a horizontal scroll.

**An untouched day says "+ Add post".** `.post-hint` is an authored icon plus a label absolutely positioned over the Post cell's input with `pointer-events: none`, so the click still lands on the input and the first keystroke just types. It hides on `:focus` and on `:not(:placeholder-shown)` — which is why an empty day's input carries a single-space placeholder rather than an empty one.

**A filled day carries a `+` that opens leftward.** `.post-cell` is a flex row, the title is `flex: 1 1 auto; min-width: 0` and `.extra-add` is `flex: none` growing from 27px to 90px on hover — so the width the button takes is the width the title gives up, and no column moves. It is hover-revealed like the grip and the ×, and quiet in the same language as `.link-add`: full-alpha `--text-3` on a dashed edge over the sunk fill, never a multiplied opacity. It and the hint never appear together — one belongs to a day with no post, the other only to a day that has one — which is why the hint can stay absolutely positioned over the whole cell. The `@media (hover: none)` block opens it permanently, because a bare `+` that can't be hovered never explains itself.

**The drop is previewed by the same function that performs it.** `CalendarBoard` calls `planPushDown` on every `onDragOver` and turns the result into two per-row props — `insertBefore` on the *first* row of the day it would land on, since the rule marks a seam between days, and `shifting` on every row of every day in the run that would move. So the lichen rule at the seam and the moss bar down the affected spines are a promise, not an estimate. If you ever add a second code path that decides where a post lands, these stop agreeing and the interface starts lying.

**Drop feedback is a seam, not a flooded row.** `.day-row--over` used to tint the whole target row, which said "replace this" — the wrong verb once the model became insertion. The rule is a 2px lichen inset at the target row's top edge. When the target day is empty the run is empty too, so only the rule shows and the indicator degrades correctly with no second treatment. Note that `box-shadow` does not merge across rules: any new state on `.cell--day` has to restate whatever the day cell already carries, which is why the composites sit together in one block after the base rule.

**Collision detection is `pointerWithin`, not the default.** dnd-kit defaults to matching the dragged element's rectangle against droppables, which lands a row below where you aimed. `pointerWithin` uses the cursor. Don't revert this.

**A droppable's id identifies a row; its `data` identifies the day.** Rows of the same day would collide on a date-shaped id, so `DayRow` registers `` `${date}#${index}` `` and carries `{ type: 'day', date }` in the payload. `handleDragEnd` and `onDragOver` both read the date off `over.data.current` and never off `over.id`. Parse the id and you get a broken drop the first time someone doubles a day.

**Dragging uses `DragOverlay`, not a transform on the `<tr>`.** A translated table row is clipped by any scroll container and drags the whole row's width around. The overlay renders a compact chip in a portal instead. If you ever style it: dnd-kit sizes the overlay to the source row, so the chip must set its own `width: max-content` or it smears across the page.

**The script link never renders as a URL.** Empty is a quiet "Add"; filled collapses to copy / open / edit. Explicit product requirement — link text is noise in a planning view.

**Due state lives on `finish_by`, not `post_date`,** and is spelled out in words next to the date (`Overdue` / `Today` / `Tomorrow`) so colour is never the only signal. `post_date` is a scheduling slot, not a deadline. See `dueStatus()` and `DUE_LABEL` in `lib/dates.ts`.

**Mutations are optimistic.** Local state first, then the write; the realtime echo reconciles. Keeps typing and dragging responsive.

## Gotchas that will bite you

**Editable text fields need `useSyncedField`.** A plain `useState(post.title)` never re-syncs, so a teammate's edit updates the database but never appears on your screen — the shared-link promise silently breaks. A plain `value={post.title}` is worse: it yanks text away mid-sentence. `useSyncedField` pulls in remote changes *except* while the field has focus. Use it for any new editable text field.

**Never put an unconditional `autoFocus` on a synced field.** An empty field sitting on a second viewer's screen will grab focus, which permanently wedges the focus guard shut and blocks every incoming update to it. `ScriptLinkField` and `FinishByField` only render their focusing input after *that* user clicks, so the autofocus can never fire on a bystander's screen. The draft row's title is the one field that autofocuses outright, and it is legal for the same reason rather than a different one: the row is local, so a bystander has no such row to be focused. If drafts ever become shared state, that `autoFocus` has to go with them.

**`FinishByField` calls `showPicker()`, which changes what Enter means.** With the native calendar open, Enter commits the day the picker has highlighted — today — not the value you just set. In tests, fill the date input and then click elsewhere to blur. Never press Enter. This cost an hour once.

**Every hover-revealed control needs a `@media (hover: none)` fallback.** The grip, the pencil, the clear-row × all fade in on hover. On a phone they would be permanently unreachable without the block near the bottom of `index.css`.

**Make a control recessive with colour, never with `opacity`.** A label at `opacity: 0.5` composites against its own surface and lands far under the contrast floor — `.link-add` measured 2.4:1 that way. The three empty-state chips — `.link-add`, `.extra-add` and `.finish-trigger--empty` — sit at full alpha in `--text-3` on a dashed edge and no fill of their own, and brighten to `--lichen` on hover. `--text-3` is tuned against `--plate-raised`, the lightest surface a row ever becomes, which is why dropping the fill cost nothing: 4.6:1 on a hovered row, 5.5:1 at rest. On touch there is no hover state to recover the contrast in, which is what makes this a rule rather than a preference.

**`<meta name="theme-color">` in `index.html` must track `--ground`.** They drifted apart once and the phone's browser chrome framed the page in a different dark than the page.

**The mobile scroll cue lives on `.sheet__scroll`, not `.sheet`.** Putting the mask on the plate itself dissolved the plate's own border and corner into the ground. The inner wrapper scrolls and fades; the plate keeps its edge. A scroll listener adds `.sheet__scroll--end` to switch the fade off once there's nothing further right, so it never promises a column that isn't there.

**`index.html` carries a direction-contract comment as the first child of `<body>`.** It records the design decision the build has to keep answering to, and it is checked into the production output on purpose. Don't strip it as dead markup.

**`vercel.json` holds a catch-all SPA rewrite.** Without it, opening a shared link directly returns 404 — which kills the entire point of the app. Don't remove it. Calendar paths are top-level, so a real static file could in principle be shadowed by one; the reserved-word guard that used to cover this is gone, and it isn't missed — a token is ten characters from a fixed alphabet and cannot collide with `api`, `assets` or a filename.

**Node is not on PATH in this environment.** Prefix commands: PowerShell `$env:PATH = "$env:ProgramFiles\nodejs;$env:APPDATA\npm;" + $env:PATH`, or bash `export PATH="/c/Program Files/nodejs:$PATH"`.

**Do not pipe values into `vercel env add` from PowerShell.** It prepends a `U+FEFF` byte-order mark to the value. A BOM in the Supabase key makes the browser throw while building the `Authorization` header, so requests die before any network call and the UI fails completely silently. Use bash: `printf '%s' "$VALUE" | vercel env add NAME production`.

## Working on it

```
npm run dev      # localhost:5173, reads .env
npm run build    # tsc -b && vite build
```

`.env` needs `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (see `.env.example`). It's gitignored.

**Verify with real browsers, not curl.** Every bug that mattered here — the silent header failure, non-syncing text edits, the focus deadlock, the off-by-one drop, the smeared drag overlay — was invisible to HTTP-level checks and only showed up driving actual browsers:

```
node verify.mjs http://localhost:5173        # name, type, link, deadline, reload, drag, duplicate, 404
node verify_sync.mjs http://localhost:5173   # two browsers: does Bob see Alice's edits?
node .impeccable/shoot.mjs http://localhost:5173 .impeccable/review my-board   # design screenshots
```

All three take a base URL, so run them against production after deploying.

## Deploying

```
vercel --prod
```

Vercel is **not** connected to GitHub, so pushing does not deploy — that needs the Vercel GitHub App authorized for `patiowizard`. Until then, deploys are manual. Env vars are already set on Vercel for production, preview, and development.
