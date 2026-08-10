/**
 * The whole icon set, drawn on one 16-unit grid at a 1.4 stroke with round
 * joins. Everything the interface points at comes from here — no glyphs, no
 * emoji, so weight and optical size stay consistent across the table.
 */

type IconProps = { className?: string }

const base = {
  viewBox: '0 0 16 16',
  width: 16,
  height: 16,
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.4,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  focusable: false as const,
}

export function GripIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className} stroke="none" fill="currentColor">
      <circle cx="6" cy="4" r="1.15" />
      <circle cx="10" cy="4" r="1.15" />
      <circle cx="6" cy="8" r="1.15" />
      <circle cx="10" cy="8" r="1.15" />
      <circle cx="6" cy="12" r="1.15" />
      <circle cx="10" cy="12" r="1.15" />
    </svg>
  )
}

export function CopyIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <rect x="5.75" y="5.75" width="7.5" height="7.5" rx="1.6" />
      <path d="M10.6 5.75V4.35a1.6 1.6 0 0 0-1.6-1.6H4.35a1.6 1.6 0 0 0-1.6 1.6V9a1.6 1.6 0 0 0 1.6 1.6h1.4" />
    </svg>
  )
}

export function OpenIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M13.25 9.1v2.55a1.6 1.6 0 0 1-1.6 1.6H4.35a1.6 1.6 0 0 1-1.6-1.6V4.35a1.6 1.6 0 0 1 1.6-1.6H6.9" />
      <path d="M9.7 2.75h3.55V6.3" />
      <path d="m7.4 8.6 5.85-5.85" />
    </svg>
  )
}

export function PencilIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M11.05 2.95a1.63 1.63 0 0 1 2.3 2.3L5.6 13H3v-2.6z" />
      <path d="m9.9 4.1 2 2" />
    </svg>
  )
}

export function CheckIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className} strokeWidth={1.8}>
      <path d="m3.4 8.4 3 3 6.2-6.8" />
    </svg>
  )
}

export function CloseIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  )
}

export function CalendarIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <rect x="2.75" y="3.75" width="10.5" height="9.5" rx="1.6" />
      <path d="M2.75 6.9h10.5M5.6 2.4v2.4M10.4 2.4v2.4" />
    </svg>
  )
}

/**
 * The product mark, and the only one — chosen over a grin and a lotus on
 * 2026-08-10. A calendar frame with a face in the page below the header rule:
 * two dot eyes and a smile, the `:)` emoticon turned upright. Two dots and an
 * arc are all that survives at the 22px the banner draws it, which is what
 * settled it. The interior window runs y 6.9 → 13.25, optical centre near
 * (8, 10.2).
 *
 * It is the one icon here that is a logo rather than something the interface
 * points at, so it stands loose beside the wordmark — never on a tile.
 */
export function MarkSmileIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <rect x="2.75" y="3.75" width="10.5" height="9.5" rx="1.6" />
      <path d="M2.75 6.9h10.5M5.6 2.4v2.4M10.4 2.4v2.4" />
      <circle cx="6.2" cy="9.2" r="0.72" fill="currentColor" stroke="none" />
      <circle cx="9.8" cy="9.2" r="0.72" fill="currentColor" stroke="none" />
      <path d="M6 10.85c.55 1.05 3.45 1.05 4 0" />
    </svg>
  )
}

export function PlusIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="M8 3.6v8.8M3.6 8h8.8" />
    </svg>
  )
}

export function ChevronDownIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="m4 6.3 4 4 4-4" />
    </svg>
  )
}

export function ChevronLeftIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="m9.7 4 -4 4 4 4" />
    </svg>
  )
}

export function ChevronRightIcon({ className }: IconProps) {
  return (
    <svg {...base} className={className}>
      <path d="m6.3 4 4 4 -4 4" />
    </svg>
  )
}
