import {
  day,
  shift,
  stamp,
  type EventData,
  type SearchIntent,
  type Session,
  type Tr,
} from './model.ts'
import { bounds, epoch, fit, distance, type Result } from './search.ts'
import { routeLink, safeUrl } from './links.ts'
export interface Stop {
  id: string
  date: string
  start: string | null
  end: string | null
  arrival: string
  minutes: number | null
  travel: number | null
  fare: number | null
}
export type Extras = { back: number | null; other: number }
export const emptyExtras: Extras = { back: null, other: 0 }
export const key = (s: Session) => [s.date, s.start, s.end].join('/')
export function createStop(
  e: EventData,
  s: Session,
  q: SearchIntent,
  now = Date.now(),
): Stop {
  let { start, end } = bounds(s)
  let length = s.start && s.end ? (end - start) / 60000 : null
  if (s.flex && length) {
    const ranges = q.slots.length
      ? q.slots.flatMap((w) =>
          [s.date, shift(s.date, -1)].flatMap((d) => {
            if (
              d < w.from ||
              d > w.to ||
              !fit(s, [{ ...w, from: d, to: d }], now)
            )
              return []
            return [
              [
                epoch(d, w.start || '00:00'),
                w.end
                  ? epoch(
                      w.end <= (w.start || '00:00') ? shift(d, 1) : d,
                      w.end,
                    )
                  : epoch(shift(d, 1)),
              ],
            ]
          }),
        )
      : [[start, end]]
    for (const [a, b] of ranges) {
      const lo = Math.max(start, a, Math.ceil(now / 60000) * 60000)
      if (lo < Math.min(end, b)) {
        start = lo
        end = Math.min(end, b)
        break
      }
    }
    length = Math.min(q.duration || 60, 60, (end - start) / 60000)
  }
  return {
    id: e.id,
    date: s.date,
    start: s.start,
    end: s.end,
    arrival: s.start ? stamp(new Date(start).toISOString()).slice(-5) : '',
    minutes: length,
    travel: null,
    fare: null,
  }
}
export function interval(x: Stop) {
  const start = x.arrival ? epoch(x.date, x.arrival) : NaN
  return { start, end: x.minutes ? start + x.minutes * 60000 : NaN }
}
import { exhibit, visits } from './lifecycle.ts'
export const sessionOf = (e: EventData | undefined, x: Stop) =>
  (e && exhibit(e) ? visits(e, x.date) : e?.sessions)?.find(
    (s) => key(s) === key(x),
  )
export interface Provider {
  direct: typeof distance
  link: typeof routeLink
}
export const transit: Provider = { direct: distance, link: routeLink }
export function review(
  plan: Stop[],
  events: EventData[],
  q: SearchIntent,
  extra: Extras,
  t: Tr,
  now = Date.now(),
) {
  let low = 0,
    high = 0,
    ticketsMissing = false,
    travelMissing = extra.back == null,
    fares = extra.back || 0
  const legs = plan.map((x, i) => {
    const e = events.find((v) => v.id === x.id),
      s = sessionOf(e, x)
    const warnings: string[] = [],
      unknown: string[] = []
    const { start, end } = interval(x)
    if (!s || !e || ['cancelled', 'postponed'].includes(e.cancellation_state))
      warnings.push(
        t(
          '場次已變更或下架，請重新選擇',
          'Session changed or removed. Reselect it.',
        ),
      )
    if (!Number.isFinite(start) || !Number.isFinite(end))
      warnings.push(
        t('請補充到達時間和停留分鐘', 'Fill in arrival and duration'),
      )
    if (start < now) warnings.push(t('活動時間已過', 'Time has passed'))
    if (s) {
      const b = bounds(s)
      if (
        (s.lastEntry && start > epoch(s.date, s.lastEntry)) ||
        (s.start && (start < b.start || (!s.flex && start !== b.start))) ||
        (s.end && (end > b.end || (!s.flex && end !== b.end)))
      )
        warnings.push(t('與官方場次時間不符', 'Outside the published session'))
      if (!s.start || !s.end || s.estimated)
        unknown.push(t('官方完整時間', 'Official timing'))
      if (s.flex || !s.start)
        unknown.push(t('場館特殊開放安排', 'Venue exceptions'))
      if (x.arrival && x.minutes) {
        const finish = stamp(new Date(end).toISOString()).slice(-5)
        if (!fit({ date: x.date, start: x.arrival, end: finish }, q.slots, 0))
          warnings.push(t('不在空閒時段內', 'Outside availability'))
        if (q.duration && x.minutes > q.duration)
          warnings.push(t('超出停留上限', 'Over duration limit'))
      }
    }
    if (x.travel == null) unknown.push(t('交通時間', 'Travel time'))
    if (x.travel != null && q.travel && x.travel > q.travel)
      warnings.push(t('超出交通時限', 'Travel limit exceeded'))
    if (i > 0) {
      const prev = interval(plan[i - 1])
      if (
        Number.isFinite(prev.end) &&
        start < prev.end + 60000 * (q.buffer + (x.travel || 0))
      )
        warnings.push(
          t('時間順序、交通或緩衝衝突', 'Order, transfer or buffer conflict'),
        )
      if (!Number.isFinite(prev.end))
        unknown.push(t('上一站結束時間', 'Previous end'))
    }
    if (e?.ticket_price_min == null) {
      ticketsMissing = true
      unknown.push(t('票價', 'Ticket price'))
    } else {
      low += e.ticket_price_min * q.people
      high += (e.ticket_price_max ?? e.ticket_price_min) * q.people
    }
    if (x.fare == null) travelMissing = true
    else fares += x.fare
    return { x, e, s, warnings, unknown, start, end }
  })
  const minimum = low + (q.allCosts ? fares + extra.other : 0)
  return {
    legs,
    low,
    high,
    fares,
    minimum,
    over: minimum > q.budget,
    possible: high - low + minimum > q.budget,
    ticketsMissing,
    travelMissing,
    uncertain: ticketsMissing || (q.allCosts && travelMissing),
  }
}
export function suggestions(
  plan: Stop[],
  rows: Result[],
  events: EventData[],
  q: SearchIntent,
  extra: Extras,
  mode: string,
  date: string,
  t: Tr,
  now = Date.now(),
) {
  const prev = events.find((e) => e.id === plan.at(-1)?.id)
  const candidates: { r: Result; x: Stop; score: number }[] = []
  for (const r of rows) {
    if (plan.some((x) => x.id === r.e.id) || r.checks.length) continue
    for (const s of r.matches) {
      if (!s.start || !s.end || (date && s.date !== date)) continue
      const x = createStop(r.e, s, q, now)
      const report = review([...plan, x], events, q, extra, t, now)
      if (report.over || report.legs.at(-1)!.warnings.length) continue
      const score =
        mode === 'cost'
          ? (r.e.ticket_price_min ?? Infinity)
          : mode === 'near'
            ? (distance(prev, r.e) ?? r.meters ?? Infinity)
            : -r.rank
      candidates.push({ x, r, score })
      break
    }
  }
  return candidates
    .sort(
      (a, b) => a.score - b.score || interval(a.x).start - interval(b.x).start,
    )
    .slice(0, 3)
}
const escapeText = (s: string) =>
  s
    .replace(/\\/g, '\\\\')
    .replace(/\r\n?|\n/g, '\\n')
    .replace(/[,;]/g, '\\$&')
function fold(s: string) {
  let result = '',
    size = 0
  for (const ch of s) {
    const n = new TextEncoder().encode(ch).length
    if (size + n > 75) {
      result += '\r\n '
      size = 1
    }
    result += ch
    size += n
  }
  return result
}
const utc = (ms: number) =>
  new Date(ms)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d\d\d/, '')
export function calendar(plan: Stop[], events: EventData[], now = Date.now()) {
  if (!plan.length) throw Error('Empty plan')
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//HK Explorer//Itinerary 1.0//EN',
    'CALSCALE:GREGORIAN',
  ]
  for (const x of plan) {
    const e = events.find((v) => v.id === x.id)
    const { start, end } = interval(x)
    if (!e || !sessionOf(e, x) || !Number.isFinite(start + end) || end <= start)
      throw Error('Invalid session')
    lines.push(
      'BEGIN:VEVENT',
      'UID:' + e.id + '-' + utc(start) + '@hk-explorer.local',
      'DTSTAMP:' + utc(now),
      'DTSTART:' + utc(start),
      'DTEND:' + utc(end),
      'SUMMARY:' + escapeText(e.title),
      'LOCATION:' + escapeText(e.address || e.venue || ''),
      'STATUS:TENTATIVE',
      'DESCRIPTION:' +
        escapeText(
          'Planned visit only. Booking not confirmed. ' +
            (safeUrl(e.official_url) || e.source_url),
        ),
      'END:VEVENT',
    )
  }
  return [...lines, 'END:VCALENDAR', ''].map(fold).join('\r\n')
}
export function itineraryDate(plan: Stop[], rows: Result[]) {
  return (
    plan.at(-1)?.date ||
    rows.find((r) => !r.checks.length && r.s.start && r.s.end)?.s.date ||
    day()
  )
}
