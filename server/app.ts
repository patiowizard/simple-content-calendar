import Fastify from 'fastify'
import rateLimit from '@fastify/rate-limit'
import files from '@fastify/static'
import { resolve } from 'node:path'
import { keyFor, openStore } from './store.ts'
import { create, mutation } from './schema.ts'
import { Conflict } from '../src/lib/calendar.ts'

export async function buildApp(path: string, serveFiles = true) {
  const app = Fastify({ bodyLimit: 96 * 1024, exposeHeadRoutes: false })
  const store = openStore(path)
  const waiting = new Map<string, Set<() => void>>()
  let connections = 0
  app.addHook('preClose', async () => {
    for (const listeners of waiting.values()) for (const wake of listeners) wake()
  })
  app.addHook('onClose', async () => store.close())
  app.addHook('onRequest', async (_request, reply) => {
    reply.headers({
      'Cache-Control': 'no-store',
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy':
        "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    })
  })
  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof Conflict) return reply.code(409).send({ error: error.message })
    const code = (error as { statusCode?: number }).statusCode ?? 500
    if (code >= 500) console.error('Request failed', (error as NodeJS.ErrnoException).code)
    return reply
      .code(code)
      .send({ error: code === 429 ? 'Too many requests. Try again shortly.' : 'Request failed.' })
  })
  await app.register(rateLimit, { global: false })
  app.get('/health', async () => {
    store.check()
    return { ok: true }
  })
  app.post(
    '/api/calendars',
    {
      config: { rateLimit: { max: 30, timeWindow: '1 minute' } },
    },
    async (request, reply) => {
      const body = create.safeParse(request.body)
      if (!body.success)
        return reply.code(400).send({ error: 'Enter a calendar name up to 60 characters.' })
      return reply.code(201).send({ token: store.create(body.data.title) })
    },
  )

  function authorize(header?: string) {
    return header && /^Bearer [\w-]{32}$/.test(header) ? keyFor(header.slice(7)) : undefined
  }

  // A long poll returns immediately on commit. Timeouts and reconnects read
  // the latest revision, including updates that landed between requests.
  app.get<{ Querystring: { after?: string } }>(
    '/api/board',
    {
      config: { rateLimit: { max: 600, timeWindow: '1 minute' } },
    },
    async (request, reply) => {
      const key = authorize(request.headers.authorization)
      const board = key && store.get(key)
      if (!key || !board) return reply.code(404).send({ error: 'Calendar not found.' })
      if (String(board.revision) !== request.query.after) return board
      if (connections >= 500) return reply.code(503).send({ error: 'Busy.' })
      await new Promise<void>((done) => {
        const pending = waiting.get(key) ?? new Set()
        const timer = setTimeout(wake, 20_000)
        function wake() {
          clearTimeout(timer)
          reply.raw.off('close', wake)
          pending.delete(wake)
          if (!pending.size) waiting.delete(key!)
          connections--
          done()
        }
        connections++
        pending.add(wake)
        waiting.set(key, pending)
        reply.raw.once('close', wake)
      })
      const latest = store.get(key)
      if (latest?.revision === board.revision) return reply.code(204).send()
      return latest
    },
  )
  app.patch(
    '/api/board',
    {
      config: { rateLimit: { max: 300, timeWindow: '1 minute' } },
    },
    async (request, reply) => {
      const key = authorize(request.headers.authorization)
      const body = mutation.safeParse(request.body)
      if (!body.success)
        return reply.code(400).send({ error: 'Check the date, link or text and try again.' })
      const result = key && store.write(key, body.data.requestId, body.data.change)
      if (!result) return reply.code(404).send({ error: 'Calendar not found.' })
      waiting.get(key!)?.forEach((wake) => wake())
      return result
    },
  )
  if (serveFiles) {
    await app.register(files, { root: resolve('dist'), cacheControl: false })
  }
  return app
}
