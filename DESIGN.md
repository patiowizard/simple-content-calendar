---
name: Content Calendar
description: A production ledger read down a column — graphite ground, one lifted paper plate ruled in hairlines, a single green ramp.
colors:
  ground: "#1d1f1d"
  ground-sunk: "#141a15"
  plate: "#262d26"
  plate-alt: "#2a322a"
  plate-raised: "#313a30"
  band: "#17301f"
  day-sticky-today: "#1e2a1f"
  day-sticky-over: "#2c3b2c"
  line-soft: "#343d33"
  line: "#43503f"
  line-strong: "#5a6b57"
  forest: "#1f3b2b"
  moss: "#3f7150"
  moss-edge: "#4b845d"
  moss-deep: "#4a825b"
  sage: "#8fb38a"
  lichen: "#c2d8b6"
  sage-wash: "rgba(143, 179, 138, 0.1)"
  sage-wash-strong: "rgba(143, 179, 138, 0.18)"
  text: "#e9ebe4"
  text-2: "#bcc4b8"
  text-3: "#9ba492"
  ink-on-green: "#f1f7ee"
  ink-on-selection: "#f2f6ef"
  ink-on-done: "#f2f7ef"
  brass: "#d9a94e"
  brass-wash: "rgba(217, 169, 78, 0.13)"
  rust: "#e8836c"
  rust-wash: "rgba(224, 112, 90, 0.13)"
  rust-ink: "#f0b3a5"
  done: "#9ccf8f"
typography:
  display:
    fontFamily: "Baskervville, Iowan Old Style, Hoefler Text, Palatino, Georgia, serif"
    fontSize: "47px"
    fontWeight: 400
    lineHeight: 1.08
    letterSpacing: "-0.015em"
  display-sm:
    fontFamily: "Baskervville, Iowan Old Style, Hoefler Text, Palatino, Georgia, serif"
    fontSize: "33px"
    fontWeight: 400
    lineHeight: 1.08
    letterSpacing: "-0.015em"
  headline:
    fontFamily: "Baskervville, Iowan Old Style, Hoefler Text, Palatino, Georgia, serif"
    fontSize: "39px"
    fontWeight: 400
    lineHeight: 1.12
    letterSpacing: "-0.012em"
  note:
    fontFamily: "Baskervville, Iowan Old Style, Hoefler Text, Palatino, Georgia, serif"
    fontSize: "16.5px"
    fontWeight: 400
    fontStyle: "italic"
    lineHeight: 1.2
    letterSpacing: "normal"
  title:
    fontFamily: "Baskervville, Iowan Old Style, Hoefler Text, Palatino, Georgia, serif"
    fontSize: "19px"
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: "0.005em"
  body:
    fontFamily: "Archivo, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "normal"
  data:
    fontFamily: "Archivo, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "14.5px"
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: "normal"
    fontFeature: "tabular-nums"
  data-sm:
    fontFamily: "Archivo, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 450
    lineHeight: 1.2
    letterSpacing: "normal"
  control:
    fontFamily: "Archivo, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "13.5px"
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: "normal"
  chip:
    fontFamily: "Archivo, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "12.5px"
    fontWeight: 400
    letterSpacing: "0.03em"
  label:
    fontFamily: "Archivo, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "11.5px"
    fontWeight: 600
    letterSpacing: "0.13em"
  label-lg:
    fontFamily: "Archivo, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    letterSpacing: "0.13em"
  flag:
    fontFamily: "Archivo, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "10.5px"
    fontWeight: 700
    letterSpacing: "0.09em"
  mock:
    fontFamily: "Archivo, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "10px"
    fontWeight: 700
    letterSpacing: "0.1em"
  mock-label:
    fontFamily: "Archivo, ui-sans-serif, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    fontSize: "9.5px"
    fontWeight: 600
    letterSpacing: "0.13em"
rounded:
  inline: "4px"
  focus: "3px"
  control: "5px"
  cell: "6px"
  sm: "7px"
  chip: "8px"
  plate-inner: "12px"
  plate: "13px"
  pill: "999px"
spacing:
  row: "40px"
  head: "46px"
  cell-x: "8px"
  cell-inner-x: "14px"
  grip-gutter: "34px"
  weekday-half: "52px"
  page-x: "56px"
  block: "26px"
components:
  button-primary:
    backgroundColor: "{colors.moss}"
    textColor: "{colors.ink-on-green}"
    rounded: "{rounded.sm}"
    padding: "0 21px"
    height: "42px"
  button-primary-hover:
    backgroundColor: "{colors.moss-deep}"
  button-primary-disabled:
    backgroundColor: "{colors.plate-raised}"
    textColor: "{colors.text-3}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.text-2}"
    rounded: "{rounded.sm}"
    padding: "0 21px"
    height: "42px"
  button-ghost-hover:
    backgroundColor: "{colors.sage-wash}"
    textColor: "{colors.text}"
  cell-input:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    rounded: "{rounded.cell}"
    padding: "0 9px"
    height: "30px"
    typography: "{typography.data}"
  cell-input-focus:
    backgroundColor: "{colors.ground-sunk}"
  post-hint:
    backgroundColor: "transparent"
    textColor: "{colors.text-3}"
    padding: "0 0 0 10px"
  post-hint-row-hover:
    textColor: "{colors.sage}"
  quiet-chip:
    backgroundColor: "{colors.ground-sunk}"
    textColor: "{colors.text-3}"
    rounded: "{rounded.cell}"
    padding: "0 11px"
    height: "27px"
  quiet-chip-hover:
    textColor: "{colors.lichen}"
  icon-button:
    backgroundColor: "transparent"
    textColor: "{colors.sage}"
    rounded: "{rounded.cell}"
    size: "29px"
  icon-button-hover:
    backgroundColor: "{colors.sage-wash}"
    textColor: "{colors.lichen}"
  row-grip:
    backgroundColor: "{colors.plate-raised}"
    textColor: "{colors.text-3}"
    rounded: "{rounded.cell}"
    size: "28px"
  row-grip-hover:
    backgroundColor: "{colors.plate-raised}"
    textColor: "{colors.lichen}"
  day-spine:
    backgroundColor: "{colors.ground-sunk}"
    dividerColor: "{colors.line}"
    weekdayColor: "{colors.text-3}"
    dateColor: "{colors.text-2}"
    weekdayWidth: "{spacing.weekday-half}"
    typography: "{typography.label-lg}"
  table-header:
    backgroundColor: "{colors.band}"
    textColor: "{colors.lichen}"
    height: "{spacing.head}"
    padding: "0 14px"
    typography: "{typography.label}"
  row-even:
    backgroundColor: "{colors.plate-alt}"
  row-hover:
    backgroundColor: "{colors.plate-raised}"
  plate:
    backgroundColor: "{colors.plate}"
    rounded: "{rounded.plate}"
  tag-forest:
    backgroundColor: "{colors.forest}"
    textColor: "{colors.lichen}"
    rounded: "{rounded.control}"
    padding: "2px 7px"
---

# Design System: Content Calendar

## Overview

**Creative North Star: "The Night Ledger"**

A gray reading room after dark. The page is a graphite ground with one sheet of paper stock lifted off it, ruled in hairlines both ways, and every signal in the room is carried by a single family of deep leafy greens. Nothing floats free: the entire interface is one plate, and everything on it is either a rule, a row, or ink. The register is calm and desk-bound, drawn for a person planning a few weeks of work at night.

Density is deliberate, but it is a *reading* density, not a cramped one. Day rows are 40px tall on a 15px base, and the table is ruled both ways so it reads as a ledger rather than a list. Structure is spent on making a seven-day block legible at a glance — heavier rules at week boundaries, a floating serif "Week of …" caption over each block — and everything else recedes. The build refuses the card grid and it refuses the seven-row merged "Week" cell of the document it replaces; week identity is text attached to a block of rows, never a cell.

Green does all the work and does it in one ramp: forest for structure, moss for state, sage for anything you can act on, lichen for the one thing that matters right now. Brass and rust exist only for deadline warnings, and they never speak alone — the word ships beside the colour. Serif appears exactly twice, at the calendar's name and at the week captions; every piece of data is set in a gothic drawn for small sizes with real tabular figures.

**Key Characteristics:**
- One lifted plate on a graphite ground; no second surface competing with it
- Three rule weights, each carrying a distinct structural meaning
- A single green ramp with four named steps and no second accent family
- 40px ruled rows on a 15px base, tabular figures, serif reserved for names and week captions
- Row controls sit centred on a column rule; the Day column is a recessed spine, not a cell
- Quiet affordances recede by colour at full alpha, never by opacity
- Deadline state is always colour plus a word

## Colors

A graphite room lit by one green ramp, with two warning hues that are never allowed to speak alone.

### Primary

- **Forest** (`{colors.forest}`): The structural green. It is the ground of the sticky header band's relatives — the today marker, the share pill's action cap, the drag chip's person tag, the landing mark. Forest is a container colour; text never sits in forest.
- **Moss** (`{colors.moss}`): The state green. It marks a thing that has changed or is engaged: focused input borders, the checked "done" box, the primary button, the today row's top and bottom hairlines, the text selection band, the scrollbar thumb on hover, and the solid edge a quiet chip takes when reached for. Moss is also the document's `accent-color`. Its two siblings are edges of the same step: **Moss Edge** (`{colors.moss-edge}`) is the primary button's lighter 1px border, **Moss Deep** (`{colors.moss-deep}`) its hover field.
- **Sage** (`{colors.sage}`): The action green. Anything you can act on that isn't a full button wears sage: icon buttons, the slug preview, the share path, the week-theme note, the "+ Add post" hint under a row hover, every caret. It is also the focus-ring colour.
- **Lichen** (`{colors.lichen}`): The focus green, the ramp's brightest step. Reserved for the one thing that matters right now — column names in the header band, the TODAY marker, the today row's date, and the hover state of any sage or quiet control.

### Secondary

- **Band Green** (`{colors.band}`): The sticky header row's field. Darker and cooler than the plate, so the header reads as printed onto the sheet rather than laid over it.
- **Sage Wash / Sage Wash Strong** (`{colors.sage-wash}`, `{colors.sage-wash-strong}`): Transient tints. The soft wash is hover and focus-ring bloom; the strong wash is a live drop target and the opening frame of the settle animation.
- **Sticky Day Solids** (`{colors.day-sticky-today}`, `{colors.day-sticky-over}`): Below 760px the Day cell pins to the left edge and rows scroll under it, so its today and drop-target tints must be pre-composited to opaque. These two are that composite and nothing else — never use them on an unpinned surface.

### Tertiary

- **Brass** (`{colors.brass}`, field `{colors.brass-wash}`): Due today or due tomorrow. Field plus a 1px inset ring plus the word.
- **Rust** (`{colors.rust}`, field `{colors.rust-wash}`, prose `{colors.rust-ink}`): Overdue, the destructive row-clear hover, and the landing form's error message. Field plus inset ring plus the word.
- **Done Green** (`{colors.done}`): The finished flag. Brighter and yellower than lichen so a completed row terminates rather than glows.

### Neutral

- **Graphite Ground** (`{colors.ground}`): The room. Carries a fixed radial moss bloom (`rgba(63,113,80,0.16)`) from above the fold; the page never scrolls the light source.
- **Sunk** (`{colors.ground-sunk}`): Anything recessed into the plate — input wells at focus, the landing preview strip, the quiet-chip field, the unchecked done box.
- **Plate / Plate Alt / Plate Raised** (`{colors.plate}`, `{colors.plate-alt}`, `{colors.plate-raised}`): The sheet, its even-row banding, and its hover lift. Three steps, tuned tight; the step between ground and plate is what makes the sheet read as lifted.
- **Line Soft / Line / Line Strong** (`{colors.line-soft}`, `{colors.line}`, `{colors.line-strong}`): The three rule weights. See The Three Rules Rule.
- **Ink** (`{colors.text}`, `{colors.text-2}`, `{colors.text-3}`): Primary data, secondary prose and week headings, and quiet labels. The third step is tuned against `{colors.plate-raised}` — the lightest surface it ever lands on — not against the resting plate.
- **Ink on Green** (`{colors.ink-on-green}`): The one near-white the system puts *on* a green field: the primary button's label. The build also carries `{colors.ink-on-selection}` on the selection band and `{colors.ink-on-done}` inside the checked done box; those are the same step drawn a point apart, recorded because they ship, not because they are a scale. New green-field text takes `{colors.ink-on-green}`.

### Named Rules

**The Three Rules Rule.** Rule weight is meaning, not decoration. `line-soft` separates one day from the next. `line` separates one column from the next and closes the plate's own border. `line-strong` marks a week-block boundary and forms the double rule under the header band. Never substitute one for another; with one weight the seven-row week has to be inferred instead of seen.

**The One Ramp Rule.** Every green on every surface is forest, moss, sage or lichen, in that order of structure → state → action → focus. There is no second accent family. A new colour needs a new meaning that none of the four can carry, and brass, rust and done are already the only ones granted.

**The Never Colour Alone Rule.** Deadline state ships as field, ring and word together. Overdue is a rust field and the word OVERDUE; due today is brass and the word TODAY. A state expressed only as a hue is not shipped.

**The Full Alpha Rule.** A recessive control is recessive by its chosen colour, at full opacity — `{colors.text-3}` on a dashed `{colors.line-strong}` edge. Never by a multiplied alpha: that composites the label's own contrast below the floor, and on touch there is no hover state left to recover it in. (`opacity` is permitted only for the purely-decorative reveals — the grip, the quiet icon button, the row-clear and the empty week note, all four of which have a `hover: none` override that restores them at full alpha — plus the dragged row's ghost and the past row's dimmed contents. That list is the whole exception; it is not a general way to make a control quiet.)

## Typography

**Display Font:** Baskervville (self-hosted, with Iowan Old Style / Hoefler Text / Palatino / Georgia fallbacks)
**Body & Data Font:** Archivo Variable, 100–900 (self-hosted, with the platform sans as fallback)

**Character:** A transitional serif for the two places the product speaks in its own voice, and a compact gothic for everything the product records. Archivo carries real tabular figures, which is most of the ink on this page; Baskervville appears only where a human named something.

### Hierarchy

- **Display** (Baskervville 400, 47px, 1.08, -0.015em): The calendar's name in the masthead. Drops to 33px under 760px.
- **Headline** (Baskervville 400, 39px, 1.12, -0.012em): The landing title and the 404 plate's title.
- **Title** (Baskervville 400, 19px): The "Week of …" caption. Set in `{colors.text-2}`, never in full ink — it is a marker, not an entry. Its optional theme note sits beside it in Baskervville *italic* at 16.5px in sage.
- **Body** (Archivo 400, 15px, 1.6): The document base size. Ledes, the masthead subline (1.55), and button labels, capped at 50–62ch. The landing input is set at body size.
- **Data** (Archivo 400, 14.5px, tabular figures): Every editable cell and the drag chip. Post titles keep the size and step to Archivo 500 — the only weight promotion in the table, because Post is the column people read. The date trigger and date input sit one step down at 13.5px. The Day column is *not* data and is set in Label-lg instead — see The Spine Rule.
- **Label** (Archivo 600, 11.5px, 0.13em, uppercase): Column names in the header band. The share pill's action cap is the same weight and size at 0.06em; the landing form label is the same idiom one step wider (12px, 0.13em).
- **Flag** (Archivo 700, 10.5px, 0.09em, uppercase): Due-state words and the TODAY marker (0.1em). DONE is the same idiom one step up (12px, 0.13em), and the empty-cell chip label sits at 12.5px.

### Named Rules

**The Two Faces Rule.** Baskervville is only ever the calendar's name, a page title, or a week caption. Everything with a value in it — every date, name, label, flag and cell — is Archivo. A serif number is a bug.

**The Self-Hosted Rule.** Both faces ship from `/fonts` as latin-subset woff2, with the two above-the-fold files preloaded in `index.html`. The data is the page; a CDN outage must not drop it to the platform sans.

**The Tabular Rule.** The table sets `font-variant-numeric: tabular-nums` at the `.grid` level, and so do the share path and slug preview. Dates and paths that shift width as they change are unreadable in a column.

## Layout

The board is a single centered column, max 1140px, with deep top air (`clamp(48px, 8vh, 96px)`) so the plate floats rather than sitting flush to the window — down to 40px under 760px. Side padding is 48px, which is not decoration: it is the clearance the drag handle needs in the margin outside the plate. Below the sheet, 120px of trailing space.

The sheet is one fixed-layout table with five columns: Day 178px (split 52px weekday / rest date), Post auto, Script 104px, Person 150px, Finish 175px. Post absorbs all slack but is deliberately not generous: a wide Post column is mostly empty on most rows, and that emptiness belongs outside the plate as page margin, not inside it as a blank cell. Finish is at a floor rather than a preference — `[✓] Mon, Aug 10th TOMORROW` is the widest that cell ever gets, and it clips a few pixels below 248px. Rows are a flat 40px with 8px horizontal cell padding; the Day cell pads 14px from the plate's edge, and the header band pads 14px to match. The action gutter is trailing space, not a column: it carries no column rule before or after it.

Week structure is a `tbody` per week. Each opens with a floating caption row — sticky beneath the header at `top: var(--head-h)` (46px), fully opaque because day rows scroll under it — and closes at the next `tbody`, whose caption carries the `line-strong` top rule that makes the block a block.

Landing is a `place-items: center` grid holding a 600px plate (460px for the 404 variant) with 42px padding, and the example strip breaks the plate's padding to full bleed at `margin: 34px -42px 0`.

**Breakpoints.** At 1180px the Day, Person and Finish columns narrow; the spine needs no long-to-short swap because it is already a date's compact form. At 900px the page pads to 16px and the TODAY marker comes inside to fill the weekday half. At 760px the page pads to 14px, the plate clips its overflow, the header and week captions release their sticky positioning, and the table takes a 734px minimum width — it scrolls sideways rather than crushing Post. The spine pins to `left: 0` there and needs nothing pre-composited to do it: it is one opaque surface at every row state.

### Named Rules

**The Control on the Seam Rule.** A row control belongs centred on a column rule, opaque enough to cover the line it sits on, revealed by row hover. The drag handle takes the rule closing the Day column; the clear × takes the one closing Due date, which is the plate's own right edge. Both were tried in the page margin and read as marks floating beside the table with no visible owner; the handle was then tried inside the Post cell's left run and left a corridor of dead space before every title. On a seam a control is out of everyone's text and still unambiguously attached to its row. It reserves no column width — the clearance comes from the Day cell's own internal split (see The Spine Rule).

**The Spine Rule.** The Day column is not a cell holding a value, it is the fixed ladder the posts hang on, and it is drawn as one recessed `{colors.ground-sunk}` surface split by a `line` hairline into a narrow weekday half (`--wd-w`, 52px) and a wider date half, each centred, both in the `label-lg` idiom. It never takes the row banding, the hover lift, the drag ghost or the settle flash — those four all exclude `.cell--day` by selector. A date that dims when its post is lifted reads as part of the post, which is the exact confusion the ladder exists to prevent. The slack the date half leaves at the cell's right edge is not waste: it is the clearance the drag handle needs.

**The Margin is for Standing Facts.** What lives outside the plate is what is true about a row without being data in it — currently the TODAY marker, on the left. The page's 56px side padding is that margin; narrow it and the marker (and the clear × on the right) push the page into a horizontal scroll. Below 900px the margin is gone, so TODAY moves inside and takes the weekday half exactly — on the one row where the word is true, the weekday is the part the date already implies.

**The Scroll, Don't Crush Rule.** On narrow screens the ledger keeps every column readable and scrolls horizontally — the standard data-table pattern — instead of stacking rows into cards or squeezing Post. The Day column and the header's first cell pin to `left: 0` with their own opaque background and column rule, so scrolling sideways never costs you the date you are looking at. Known constraint: at 390px, Person and Finish Video by require that sideways scroll to reach. This is the accepted cost of the pattern, not an aspiration to fix by stacking.

**The Inner Scroller Rule.** The horizontal scroll and its fade cue live on `.sheet__scroll`, never on `.sheet`. The mask must dissolve the table's right edge, not the plate's own border and rounded corner. The cue is a right-edge linear-gradient mask that switches off via `.sheet__scroll--end` once there is nothing further right; a fade that persists at the end promises a column that isn't there.

## Elevation & Depth

Depth is tonal first and shadowed second. The three plate steps (`plate` → `plate-alt` → `plate-raised`) do all the in-table layering: even-row banding, then hover lift. Rules, not shadows, define every internal boundary.

Shadows appear in exactly three structural places — the plate's own lift off the ground, the sticky header's proof that rows pass under it, and the drag chip in flight — plus a face on the primary button and inset rings on state. Each of those three is a single soft cast and nothing more; a shadow is never used to draw a line. There are no offset or hard shadows anywhere; every cast is a soft downward blur, and the white alphas in the stacks (`rgba(255,255,255,0.035)` on the sheet, `rgba(194,216,182,0.06)` on the landing plate, `rgba(255,255,255,0.09)` on the button) are 1px inset highlights standing in for a top edge catching light.

### Shadow Vocabulary

- **Plate lift** (`0 1px 0 rgba(255,255,255,0.035) inset, 0 34px 80px -34px rgba(0,0,0,0.9), 0 4px 14px -8px rgba(0,0,0,0.7)`): The sheet. The wide, far-offset cast is what separates plate from ground. The landing plate is the same device with a lichen-tinted inset (`rgba(194,216,182,0.06)`) and a tighter second cast (`0 2px 10px -5px rgba(0,0,0,0.7)`).
- **Header cast** (an 8px band, `rgba(0,0,0,0.42)` → `rgba(0,0,0,0.17)` at 45% → transparent): Under the sticky header band, to prove rows scroll beneath it. This is the one cast in the system that is *not* a `box-shadow`, and it can't be. The header is five cells, so a shadow is cast five times, and every shadow fades at its own left and right edge — at each column seam two fading edges met and the cast came out scalloped rather than continuous. The gradient is a pseudo-element on each cell, pinned to run at full strength past its own column rule (`right: -1px`, since offsets measure from the padding box), so the five bands butt into one unbroken shadow. It approximates the gaussian the old `0 9px 14px -10px rgba(0,0,0,0.8)` was drawing. It used to carry a two-layer double rule above the cast — 2px of `plate` then a second `line-strong` hairline, the ledger's device for separating column names from entries. Removed by the owner: at this size it didn't read as a device, it read as a stray line floating below the header, and it pushed the first week caption visually away from the head. The header's own 1px `line-strong` bottom border is the entire boundary now.
- **In flight** (`0 18px 40px -14px rgba(0,0,0,0.95)`): The drag chip only, paired with a -1.1deg rotation.
- **Button face** (`0 1px 0 rgba(255,255,255,0.09) inset, 0 6px 16px -8px rgba(0,0,0,0.8)`): The primary button; dropped entirely when disabled.
- **State ring** (`inset 0 0 0 1px` at 0.28 brass / 0.32 rust): Deadline fields, and `inset 0 ±1px 0` for the today and drop-target row edges. Rings, not glows.
- **Focus bloom** (`0 0 0 3px var(--sage-wash)`): The only soft ring in the system, on a focused input.
- **Floating over the page** (`0 6px 18px rgb(0 0 0 / 0.4)`): The person overflow popover, and nothing else. Deliberately the tightest cast in the set — it hovers just off the surface for as long as you are looking at it, and anything wider would read as a second sheet. The unscheduled pocket deliberately takes *no* cast: it is welded to the plate, and a shadow would peel it back off.

Two masks use `#000` and a low black alpha as pure opacity stops, not as colour: the landing preview's bottom fade (`linear-gradient(#000 58%, rgba(0,0,0,0.12))`) and the narrow-screen scroll cue (`linear-gradient(to right, #000 calc(100% - 28px), rgba(0,0,0,0.22))`).

### Named Rules

**The Rules-Not-Shadows Rule.** Inside the plate, separation is a hairline. A new internal boundary gets a rule at one of the three weights; it does not get a shadow, and it never gets a hard offset shadow.

## Shapes

A short radius ladder, all of it soft. The plate is 13px, and its inner corner cells clip to 12px so the table's rounded corners sit inside the border rather than on it. Buttons, the landing input, the deadline field and the drag grip take 7px. Cell-scale controls — inputs, icon buttons, the empty-cell chip, the date trigger, the row-clear — take 6px. Small solids (the TODAY tag, the done box, skeleton rows) take 5px. The global focus ring rounds at 3px so it hugs whatever it lands on. The share pill and the drag chip's person tag take a full 999px round; the drag chip itself is 8px.

Borders are the form language. The plate carries a single `line` border; every internal division is a 1px hairline; and the whole ledger reads as a ruled grid — column rules at `line`, day rules at `line-soft`. The header band's column rules are a sage tint at 0.14 rather than a neutral, so the band reads as one printed strip.

Dashed 1px is the empty-optional idiom. An empty script link and an unset finish date both wear a dashed `line-strong` edge that goes solid `moss` when reached for. Nothing else in the system is dashed.

Icons are one 16-unit grid, `fill: none`, 1.4 stroke, round caps and joins, `currentColor`, rendered at 18px in row controls and 14px inside the done box. No glyphs, no emoji, no icon font.

## Components

### Buttons

- **Shape:** Softly rounded (7px, `{rounded.sm}`), 42px tall, 21px horizontal, label at body size.
- **Primary:** Moss field, a lighter `{colors.moss-edge}` border, `{colors.ink-on-green}` label, inset top highlight. Hovers to `{colors.moss-deep}`, presses down 1px, and when disabled falls to `plate-raised` with `text-3` ink and no shadow.
- **Ghost:** Transparent on a `line` edge with `text-2` ink; hover brightens the edge to `line-strong`, the ink to full, and floods a sage wash. This is the "Show 4 more weeks" control at the foot of the sheet.
- **Transitions:** 0.16s on `{ease}` (`cubic-bezier(0.2, 0, 0, 1)`) for background, border, colour and transform.

### Cards / Containers

- **The plate** is the only container. 13px corners, `plate` field, `line` border, plate-lift shadow. Landing pads it 42px; the board plate pads nothing — the table meets its edge and clips to it at 12px.
- Do not nest a plate inside a plate. Recessed regions use `ground-sunk` with a top rule instead (the landing example strip is the reference).
- **The pocket** is the one surface that grows out of the sheet rather than sitting inside it: a 244px panel welded to the plate's right edge, `plate` field, `line` border with the *left* edge dropped and only the right corners rounded, and **no shadow at all** — not the plate lift, not the floating cast. It is a compartment the table opens, not a card resting near it, and any cast would peel it off the plate it is joined to. Separation here is the border and the fill, which is the same rule every other boundary inside the sheet follows. It is anchored to the sheet and sticks at the header's height, so it rides with the week captions instead of the window. Closed it is a `ground-sunk` sliver in `text-3` at full alpha, exactly one week caption tall (50px) and filling that band; while a drag is in flight it widens and takes a `moss` border. Every state opens outward to the right and only slides back over the table when the window has no ground left to give. Its drop state is the same 2px `lichen` inset the day rows use at their seam.

### Inputs / Fields

- **Cell input:** No chrome at rest — transparent field, transparent 1px border, 30px tall, 6px corners, sage caret, 14.5px data. Hover raises a `line` border; focus swaps to a moss border, a sunk `ground-sunk` well, and a 3px sage-wash bloom. Placeholder is `text-3` and is a single em dash on a filled row.
- **Landing input:** The same idiom made explicit — always-visible `line-strong` border on a sunk field, 42px tall, body size.
- **Focus fallback:** Anything without a bespoke focus treatment takes the global 2px sage outline at 2px offset, rounded 3px.

### Table (Signature Component)

The ledger is the product. Sticky band header in uppercase lichen labels over `band` at 46px, closed by a double `line-strong` rule. Rows alternate `plate` / `plate-alt`, lift to `plate-raised` on hover, and carry five states that never stack ambiguously:

- **Today:** a 0.055 sage tint (0.095 on hover) with moss hairlines top and bottom, the date in lichen, and a forest TODAY tag.
- **Past:** the row's own contents at 0.52 opacity, restored to full on hover. Past days are context, not work.
- **Insertion point:** a 2px `lichen` inset rule at the top edge of the day the post would land on. A drop is an insertion, so it is marked on the seam it inserts at — flooding the whole row said "replace this", which is the wrong verb. Where the target day is empty nothing else shows, and that is correct.
- **Shifting:** a 3px `moss` inset bar down the left of the spine on every day whose post is about to be pushed a day later, with its date going `lichen`. It marks exactly the run the drop will move, computed by the same planner that will move it.
- **Dragging:** the source row's cells at 0.32, excluding the Day cell — see The Spine Rule.
- **Settled:** a 0.9s one-shot fade from `sage-wash-strong` to transparent on every row the cascade touched, again excluding the Day cell.

Two authored motions now, not one: the settle, and the 0.12s `box-shadow` fade that brings the insertion rule in rather than snapping it. `box-shadow` does not merge across rules, so any new state on the Day cell must restate what that cell already carries; the composites live in one block after the base rule, where equal specificity makes source order decide.

A day can hold more than one post, and when it does it emits one row per post. **The states above belong to the day, not to the row.** Today's moss hairlines bracket the pair — one above, one below, never a doubled rule through the middle. The insertion rule marks the day's top seam only. The shifting bar runs the pair's whole spine, because they move together. The band is shared. And the spine writes its date once: the rows before a day's last drop their own bottom rule so the Day column reads as one rung, while the cells beside it keep their hairline and stay two posts. One ladder, two pieces of cargo.

### Row Affordances

- **Grip** (28px, six dots on the icon grid at 18px, centred on the rule closing the Day column): `text-3`, invisible until the row is hovered and permanently visible under `hover: none`. It arrives already filled `plate-raised` inside a `line` edge, because a transparent button centred on a hairline lets the line run straight through the dots; its own hover takes the ink to lichen and the edge to `line-strong`. Cursor `grab` / `grabbing`.
- **Add-post hint** (`+` icon plus the words "Add post", 14px `text-3`, going sage on row hover): the empty Post cell's invitation. See The Hint Doesn't Take the Click Rule.
- **Extra post** (27px closed, 90px open, at the Post cell's right edge): the quiet-chip language below, holding a `+` alone until its own hover slides "Extra post" out beside it. Two reveals doing two jobs — the row's hover says the control is there, the control's hover says what it does. It opens *leftward* into the title's space, never outward: the width it takes is the width the title gives up, so nothing outside the cell moves. Permanently open under `hover: none`, since a bare `+` has no second state to explain itself in.
- **Row clear** (26px, close icon in the 42px trailing gutter): same reveal rule as the grip; hover goes rust on a rust wash.
- **Quiet chip** ("Add Link", "Set date", the day's `+`): 27px, dashed `line-strong` edge on **no fill at all**, `text-3` ink at 12.5px. Row hover or its own hover/focus takes the ink to lichen and the edge to solid moss. One language for every empty optional cell — an outline waiting to be filled, never a second surface set into the cell. The two that once carried a `ground-sunk` field were the odd ones out beside "Set date"; the ink is tuned against `plate-raised` regardless, so the fill was never what held them above the floor.
- **Icon button** (29px): sage on transparent; hover is a sage wash inside a `line-strong` edge with lichen ink. A confirmed action (link copied) swaps the icon to a check in `done` green.

### Deadline Field

A flex row of checkbox, date trigger, and state word, padded 3px/7px on 7px corners. Unset, the trigger is a quiet chip. Set, it is bare 13.5px data with a hover border. Due today or tomorrow paints the whole field brass-wash inside a brass ring with the word in brass; overdue does the same in rust. Done replaces date and flag with a 20px moss-filled check box (`{colors.ink-on-done}` mark) and the word DONE in `done` green, and clears all state colour. The word is never optional.

### Navigation

There is none in the conventional sense. The masthead is the whole of it: serif calendar name, one line of body prose, and the share pill — a 999px `plate` capsule on a `line` edge, holding the tabular 14px sage path and a forest/lichen uppercase action cap that flips to "Link copied" for 1.6s.

### Week Caption

Serif "Week of August 9th" in `text-2` at 19px, with an optional italic sage theme note at 16.5px behind a middot separator. Sticky under the header, fully opaque, and preceded by a `line-strong` rule at every boundary but the first. It is a floating caption over a block of rows, never a table cell.

### Named Rules

**The Hint Doesn't Take the Click Rule.** A hint that invites an action must never intercept the click it invites. The "+ Add post" affordance is absolutely positioned over the still-live input at `inset: 0` with `pointer-events: none`, and it clears itself through the input's own state — `:focus` and `:not(:placeholder-shown)` — so the first keystroke lands in the field with nothing to dismiss. Any future overlaid hint uses the same three parts: absolute over the control, pointer-events off, hidden by the control's state.

## Do's and Don'ts

### Do:

- **Do** pick rule weight by meaning: `line-soft` between days, `line` between columns, `line-strong` at week boundaries and in the header's double rule.
- **Do** keep every green in the one ramp — forest structure, moss state, sage action, lichen focus — and spend lichen on the single most urgent thing on screen.
- **Do** ship the word with the colour on any state a person could miss: OVERDUE, TODAY, TOMORROW, DONE.
- **Do** centre a row-level control on a column rule and make it opaque, and keep the page's 56px side padding that clears the TODAY marker and the clear ×.
- **Do** build an overlaid hint as absolute + `pointer-events: none` + hidden by the underlying control's own `:focus` / `:not(:placeholder-shown)` state.
- **Do** make quiet controls recede by colour at full alpha (`text-3` on a dashed `line-strong` edge), and give any hover-revealed control a `@media (hover: none)` rule that restores it at full alpha.
- **Do** keep `theme-color` in `index.html` tracking `{colors.ground}` exactly, or the phone's chrome frames the page in a different dark than the page.
- **Do** self-host both faces from `/fonts` as latin-subset woff2 and preload the two above-the-fold files.
- **Do** set tabular figures anywhere numbers change in place — table cells, share paths, slug previews.
- **Do** put the horizontal scroller and its fade mask on the inner `.sheet__scroll`, and switch the mask off with `.sheet__scroll--end` at the end of the track.
- **Do** pre-composite a tint to an opaque solid when it lands on a sticky pinned cell that rows scroll under.
- **Do** draw new icons on the same 16-unit grid at 1.4 stroke with round joins, in `currentColor`.

### Don't:

- **Don't** dim a control with `opacity` to make it quiet. A multiplied alpha drops its label below the contrast floor, and touch has no hover state to recover it in.
- **Don't** introduce a second accent family, a blue, or a neutral gray for state. If a new signal is needed, it earns a ramp step or it uses the existing brass/rust/done trio.
- **Don't** encode a deadline, or anything else warning-shaped, in colour alone.
- **Don't** give an internal boundary a shadow. Inside the plate, separation is a hairline; hard offset shadows appear nowhere in this world.
- **Don't** nest a plate inside a plate, or add a second lifted surface to a page. One sheet per view — the pocket is an edge-pinned overlay on the floating cast, which is what keeps it from reading as a second one.
- **Don't** set a value in the serif. Baskervville is names, titles and week captions only.
- **Don't** put the week label in a table cell, or turn a row into a card. Both are the document this replaces.
- **Don't** park a row control in a cell's whitespace or out in the margin — it goes on a column rule, opaque, and reserves no table width.
- **Don't** let the Day cell take a row state that belongs to the post: no banding, no hover lift, no drag ghost, no settle flash. A date that dims when its post is lifted reads as part of the post.
- **Don't** mark a drop by flooding the target row. The seam is the insertion point; the row is not being replaced.
- **Don't** let a hint or overlay sit above an interactive control without `pointer-events: none`.
- **Don't** stack the ledger into cards on narrow screens; it scrolls sideways with the Day column pinned.
- **Don't** put the scroll mask on `.sheet` — it will dissolve the plate's own border and corner.
- **Don't** add glyph, emoji, or icon-font symbols; every mark comes from the icon set.
- **Don't** autofocus a shared field on load; focus belongs to the user who clicked.
