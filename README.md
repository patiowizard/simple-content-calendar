# when2post

A live content calendar for small teams. Create a calendar, bookmark the link and share it. Anyone with the full link can edit. Renaming keeps the address. The example calendar stays in the browser.

## Development

Use Node 24.14+ in the Node 24 line. No hosted database, API keys or external services are required.

```sh
npm ci
npm run dev
```

Open Vite's printed address. It proxies /api to Fastify on loopback, port 8080 by default. Restart after server changes.

```sh
npm run lint
npm run build
npm test
npx playwright install chromium
npm run test:e2e
npm start
```

The browser test uses an in-memory database and production build. Fastify serves the UI and API together in production. Set DATA_DIR (default ./data), PORT and HOST as needed. Run one process per database behind HTTPS. Health is available at /health.

React renders a Sunday-first table. Fastify validates edits and uses the same scheduling logic that previews moves in the browser. Each edit commits one SQLite transaction. Live updates use revision-based long polling with a 20-second idle timeout.

New calendars use random 192-bit tokens. Keep links and database backups private. There is no account recovery or read-only role. This is a fresh deployment. Previous Supabase links are independent.

See the [audit](docs/audit.md), [deployment and recovery](docs/deployment.md), [product notes](PRODUCT.md) and [design notes](DESIGN.md).
