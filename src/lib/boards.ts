// Creating and renaming a calendar. Both are now almost nothing, and that is
// the point: a name has no uniqueness rule to enforce, because the name is no
// longer the address. See `lib/links.ts` for why that changed.

import { supabase } from './supabase'
import { newBoardToken } from './links'

export type BoardResult = { token: string; error?: undefined } | { token?: undefined; error: string }

/** Long enough for anything anyone means, short enough that the masthead holds it. */
export const MAX_TITLE_LENGTH = 60

export function cleanTitle(input: string): string {
  return input.trim().replace(/\s+/g, ' ').slice(0, MAX_TITLE_LENGTH)
}

export async function createBoard(title: string): Promise<BoardResult> {
  const name = cleanTitle(title)
  if (!name) return { error: 'Give it a name first.' }

  const token = newBoardToken()
  const { error } = await supabase.from('boards').insert({ name: token, title: name })

  // 23505 is the unique index on `name`. At 49 bits of token this is a lottery
  // win rather than a race, so it gets a message instead of a retry loop —
  // clicking the button again mints a completely different token.
  if (error) {
    return {
      error:
        error.code === '23505'
          ? 'Something went wrong minting the link. Try that once more.'
          : "Couldn't create that calendar. Check your connection and try again.",
    }
  }

  return { token }
}

/**
 * Renaming only ever touches `title`. The link is a token and does not move,
 * which is why this can no longer break anything anyone is holding.
 */
export async function renameBoard(boardId: string, title: string): Promise<{ error?: string }> {
  const name = cleanTitle(title)
  if (!name) return { error: 'Give it a name first.' }

  const { error } = await supabase.from('boards').update({ title: name }).eq('id', boardId)
  if (error) return { error: "Couldn't rename that calendar. Check your connection and try again." }

  return {}
}
