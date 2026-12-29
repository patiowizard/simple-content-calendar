import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { buildApp } from './app.ts'

const dev = process.argv.includes('--dev')
const dir = process.env.DATA_DIR || 'data'
mkdirSync(dir, { recursive: true, mode: 0o700 })
const app = await buildApp(join(dir, 'calendar.sqlite'), !dev)
let vite: import('vite').ViteDevServer | undefined
app.addHook('onClose', async () => {
  await vite?.close()
})
const address = await app.listen({
  host: process.env.HOST || '127.0.0.1',
  port: Number(process.env.PORT || 8080),
})
if (dev) {
  const { createServer } = await import('vite')
  vite = await createServer({ server: { proxy: { '/api': address } } })
  await vite.listen()
  vite.printUrls()
} else console.log('when2post listening on', address)
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => void app.close())
