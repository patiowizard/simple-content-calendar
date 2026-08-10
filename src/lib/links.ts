// A calendar's address is a random token, and its name is just a name.
//
// It used to be the other way round: `boards.name` held a slug made from what
// you typed, so "Build To Do" lived at /build-to-do. That made the create form
// an oracle. Two people can want the same name, so the form had to say "that
// name is already in use" — which told a stranger the name existed, and the
// name *was* the address, so the next thing they typed was the address. The
// refusal was carefully designed not to link you in, and it didn't have to: it
// named the door, and the door had no lock.
//
// So the path is now unguessable and carries no meaning, the display name is
// free text with no uniqueness rule at all, and "is this name taken" stops
// being a question the server ever answers.
//
// `boards.name` still stores the path — the column keeps its job, it just stops
// deriving its value from the title, which is why this needed no migration.

/**
 * No 0/o, 1/l/i, or u — the first two so a token survives being read aloud or
 * copied by hand, the last so a random string can't spell something
 * unfortunate. 30 characters over 10 places is about 49 bits, far past guessing
 * for a board count that will never leave three digits.
 */
const ALPHABET = '23456789abcdefghjkmnpqrstvwxyz'
const TOKEN_LENGTH = 10

/** The address of a new calendar. Uses the CSPRNG, never `Math.random()`. */
export function newBoardToken(): string {
  const bytes = new Uint8Array(TOKEN_LENGTH)
  crypto.getRandomValues(bytes)
  // Modulo bias here is negligible: 256 % 30 leaves the first 16 characters
  // very slightly favoured, costing a fraction of a bit out of 49.
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('')
}
