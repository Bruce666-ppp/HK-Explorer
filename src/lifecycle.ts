import {
  day,
  shift,
  weekday,
  type EventData as Event,
  type Session,
  type SearchIntent,
  type Tr,
} from './model.ts'
export const exhibit = (e: Event) =>
  e.event_type === 'ongoing_exhibition' || e.event_type === 'permanent'
export const remaining = (e: Event, today: string) =>
  e.exhibition_end_date
    ? (Date.parse(e.exhibition_end_date) - Date.parse(today)) / 86400000
    : undefined
export function allowed(e: Event, q: SearchIntent, today: string) {
  if (
    q.kind !== 'any' &&
    q.kind !==
      (e.event_type ??
        (e.sessions.length === 1 ? 'single_session' : 'multi_session'))
  )
    return false
  if (!exhibit(e)) return q.phase === 'any'
  const a = e.exhibition_start_date,
    b = e.exhibition_end_date
  if (b && b < today) return false
  switch (q.phase) {
    case 'current':
      return e.event_type === 'permanent' || (!!a && a <= today && !!b)
    case 'upcoming':
      return !!a && a > today
    case 'week':
    case 'month':
      return !!b && b <= shift(today, q.phase === 'week' ? 7 : 30)
    default:
      return true
  }
}
export function closed(e: Event, d: string) {
  if (e.special_closure_dates?.includes(d)) return true
  const custom = e.special_opening_hours?.[d]
  if (custom) return !custom.length
  return (
    (!e.hours_until || d <= e.hours_until) &&
    !!e.weekly_closed_days?.includes(weekday(d))
  )
}
function entry(e: Event, end: string | null) {
  if (e.last_admission_time) return e.last_admission_time
  if (end && e.last_admission_minutes !== undefined) {
    const dt =
      Date.parse('2000-01-01T' + end + ':00Z') -
      60000 * e.last_admission_minutes
    return new Date(dt).toISOString().slice(11, 16)
  }
}
export function visits(e: Event, d: string): Session[] {
  if (
    closed(e, d) ||
    (e.exhibition_start_date && d < e.exhibition_start_date) ||
    (e.exhibition_end_date && d > e.exhibition_end_date)
  )
    return []
  const windows =
    e.special_opening_hours?.[d] ??
    (!e.hours_until || d <= e.hours_until
      ? e.opening_hours?.[weekday(d)]
      : undefined)
  if (windows)
    return windows.map(([start, end]) => ({
      date: d,
      start,
      end,
      flex: true,
      lastEntry: entry(e, end),
    }))
  const known = e.sessions.filter((s) => s.date === d)
  if (known.length)
    return known.map((s) => ({ ...s, flex: true, lastEntry: entry(e, s.end) }))
  if (
    e.listed_days_only ||
    (!e.exhibition_start_date && e.event_type !== 'permanent')
  )
    return []
  return [
    { date: d, start: null, end: null, flex: true, lastEntry: entry(e, null) },
  ]
}
export function candidates(e: Event, q: SearchIntent, today: string) {
  if (!exhibit(e)) return e.sessions
  const dates = new Set<string>()
  const start =
    e.exhibition_start_date && e.exhibition_start_date > today
      ? e.exhibition_start_date
      : today
  const ranges = q.slots.length
    ? q.slots
    : [{ from: start, to: shift(start, 365), start: '', end: '' }]
  for (const r of ranges) {
    const last = r.end && r.end <= r.start ? shift(r.to, 1) : r.to
    for (
      let d = r.from < start ? start : r.from;
      d <= last &&
      (!e.exhibition_end_date || d <= e.exhibition_end_date) &&
      dates.size < 1830;
      d = shift(d, 1)
    )
      dates.add(d)
  }
  return [...dates].sort().flatMap((d) => visits(e, d))
}
export function phase(e: Event, t: Tr, today = day()) {
  const a = e.exhibition_start_date,
    n = remaining(e, today)
  if (n !== undefined && n < 0) return t('已結束', 'Ended')
  if (a && a > today) return t('即將開展', 'Upcoming')
  if (closed(e, today)) return t('今日休館', 'Closed today')
  if (e.event_type === 'permanent') return t('常設展覽', 'Permanent exhibition')
  if (n === undefined) return t('結束日期未公布', 'End date unannounced')
  if (!a) return t('展期待核實', 'Dates unconfirmed')
  return n <= 7 ? t('即將閉展', 'Closing soon') : t('展覽進行中', 'On view')
}
