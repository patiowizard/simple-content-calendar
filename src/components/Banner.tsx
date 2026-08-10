import { Link } from 'react-router-dom'
import { MarkSmileIcon, PlusIcon } from './icons'

/**
 * The product's own name on a page otherwise owned by one calendar. It sits
 * inline at the top of the 970px column rather than fixed to the window: the
 * pocket rail (z-index 5) and dnd-kit's portalled overlay both live above the
 * board, and a sticky bar would be one more layer to keep them out of.
 *
 * The wordmark is the way home, and the button says the same thing louder —
 * making a second calendar was previously a matter of editing the URL.
 *
 * The mark and word are the same lockup as the landing page one step down; the
 * optical nudge on `.banner__mark` is explained there.
 */
export function Banner() {
  return (
    <div className="banner">
      <Link className="banner__brand" to="/">
        <span className="banner__mark" aria-hidden="true"><MarkSmileIcon /></span>
        <span className="banner__word">when2post</span>
      </Link>
      {/* The label is hidden below 560px, so the accessible name comes off the
          link itself and survives that. */}
      <Link className="btn btn--ghost btn--sm banner__new" to="/" aria-label="Create new calendar">
        <PlusIcon />
        <span className="banner__new-label">Create new calendar</span>
      </Link>
    </div>
  )
}
