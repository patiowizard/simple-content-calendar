// A calendar's slug is its address. `boards.name` stores the slug itself, so the
// path and the row key are the same string and no extra column is needed.

const RESERVED = new Set(['c', 'api', 'assets', 'new', 'index', 'favicon.svg', 'robots.txt'])

export const MAX_SLUG_LENGTH = 48

export function slugify(input: string): string {
  return input
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '') // combining marks left behind by NFKD
    .toLowerCase()
    .replace(/[‘’']/g, '') // don't turn "Andre's" into "andre-s"
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/-+$/g, '')
}

export function isReservedSlug(slug: string): boolean {
  return RESERVED.has(slug)
}

/** Turn `build-to-do` back into `Build To Do` for display. */
export function titleFromSlug(slug: string): string {
  const words = slug.split('-').filter(Boolean)
  if (!words.length) return 'Untitled calendar'
  return words.map((w) => w[0].toUpperCase() + w.slice(1)).join(' ')
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function looksLikeUuid(value: string): boolean {
  return UUID.test(value)
}
