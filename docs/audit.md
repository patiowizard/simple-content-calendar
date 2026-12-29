# Rebuild audit

Reviewed the source, schema, dependencies and release setup at abf66a0. No live user records were read.

| Finding | Impact | Resolution |
| --- | --- | --- |
| Critical · Supabase policies allowed all three tables to be read and written unconditionally | A client with the public app key could enumerate or change unrelated calendars if deployed as written. | The Fastify API authorizes each read and write using one calendar token. There is no listing endpoint. Tests cover cross-calendar isolation. |
| High · Moves were saved row by row | Interrupted requests could leave a shift partly applied. | Server computes moves against current state and commits one SQLite transaction. Stale move sources and accidental duplicate dates are rejected. |
| High · Optimistic writes often discarded errors and subscriptions followed separate reads | Failed saves could look successful or concurrent updates could be missed. | Revisioned snapshots, queued writes, retries, visible connection state and rejection messages. |
| High · Four npm audit findings | Vite was rated critical, react-router and source-map-js high, react-router-dom moderate. Ratings alone do not establish exploitation. | Removed unused dependencies, updated the lockfile and verified a clean install and audit. |
| Medium · Unvalidated script addresses and implicit clipboard permissions | Unsupported link schemes or copy failures could interrupt sharing. | HTTP(S) validation, referrer suppression and manual copy fallback. |
| Medium · Drag-only scheduling, hidden mobile drawer and color-only deadlines | Phone and keyboard users had incomplete scheduling access. | Row actions, mobile layout, deadline text and an accessible unscheduled list. |
| Medium · Hosted service dependency and scripts with manual verdicts | No reproducible local deployment or release gate. | Automated API, storage and browser tests, non-root image, restart check and verified artifact delivery. |

## Remaining limits

- The old hosted database retains its original policies until its operator independently restricts or retires it. The rebuild never contacts it.
- Link holders can edit or delete posts. The [fragment](https://developer.mozilla.org/en-US/docs/Web/URI/Reference/Fragment) keeps the token out of normal HTTP request URLs. Bookmarks, history and shared messages still contain it. Never log Authorization headers.
- Concurrent changes to one field resolve in commit order. Separate field patches merge. Pending writes retry while the page stays open. Closing an offline tab can lose unsent changes. Retry IDs cover the last 64 operations per calendar.
- One Node process owns live notifications. Full snapshots favor small teams. Each calendar is limited to 2,000 posts or 1 MiB. Requests and open polls are bounded. People behind one proxy share a rate quota. Monitor capacity on public installations.
- The historical reference screenshot remains outside the web bundle and image.
