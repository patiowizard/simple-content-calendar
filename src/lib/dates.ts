const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
]

export function toISODate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function fromISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export function addDays(date: Date, n: number): Date {
  const copy = new Date(date)
  copy.setDate(copy.getDate() + n)
  return copy
}

export function startOfWeek(date: Date): Date {
  const copy = new Date(date)
  copy.setHours(0, 0, 0, 0)
  copy.setDate(copy.getDate() - copy.getDay())
  return copy
}

export function startOfDay(date: Date): Date {
  const copy = new Date(date)
  copy.setHours(0, 0, 0, 0)
  return copy
}

function ordinal(n: number): string {
  const rem100 = n % 100
  if (rem100 >= 11 && rem100 <= 13) return `${n}th`
  switch (n % 10) {
    case 1: return `${n}st`
    case 2: return `${n}nd`
    case 3: return `${n}rd`
    default: return `${n}th`
  }
}

export function formatDayLabel(iso: string): string {
  const date = fromISODate(iso)
  const dayName = DAY_NAMES[date.getDay()]
  const month = MONTH_NAMES[date.getMonth()]
  return `${dayName}, ${month} ${ordinal(date.getDate())}`
}

export interface WeekGroup {
  startDate: string // ISO, Sunday
  days: string[] // 7 ISO dates
}

export function buildWeekGroups(anchorSunday: Date, count: number): WeekGroup[] {
  const groups: WeekGroup[] = []
  for (let w = 0; w < count; w++) {
    const weekStart = addDays(anchorSunday, w * 7)
    const days: string[] = []
    for (let d = 0; d < 7; d++) {
      days.push(toISODate(addDays(weekStart, d)))
    }
    groups.push({ startDate: toISODate(weekStart), days })
  }
  return groups
}

export function defaultWeekLabel(weekIndex: number): string {
  return `Week ${weekIndex + 1}`
}

export type DueStatus = 'none' | 'soon' | 'late'

export function dueStatus(finishBy: string | null, isDone: boolean): DueStatus {
  if (isDone || !finishBy) return 'none'
  const today = startOfDay(new Date())
  const target = fromISODate(finishBy)
  const diffDays = Math.round((target.getTime() - today.getTime()) / 86400000)
  if (diffDays < 0) return 'late'
  if (diffDays <= 1) return 'soon'
  return 'none'
}
