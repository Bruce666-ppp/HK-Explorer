import {
  day,
  districts,
  fresh,
  shift,
  weekday,
  type EventData as Event,
  type Session,
  type Slot,
  type Station,
  type SearchIntent,
  type Tr,
} from './model.ts'
import { allowed, candidates, exhibit } from './lifecycle.ts'
export const epoch = (d: string, h = '00:00') =>
  Date.parse(d + 'T' + h + ':00+08:00')
export function bounds(s: Session) {
  const start = epoch(s.date, s.start || '00:00')
  let end = s.end
    ? epoch(s.date, s.end)
    : s.start
      ? start
      : epoch(shift(s.date, 1))
  if (s.end && end <= start) end += 86400000
  return { start, end }
}
export function fit(s: Session, slots: Slot[], now: number) {
  const { start, end } = bounds(s)
  if (s.flex || !s.start ? end <= now : start < now) return false
  const deadline = s.lastEntry ? epoch(s.date, s.lastEntry) : Infinity
  if (now > deadline) return false
  if (!slots.length) return true
  for (const w of slots) {
    for (const d of [s.date, shift(s.date, -1)]) {
      if (
        d < w.from ||
        d > w.to ||
        (w.weekly.length && !w.weekly.includes(weekday(d)))
      )
        continue
      const lo = epoch(d, w.start || '00:00')
      const hi = w.end
        ? epoch(w.end <= (w.start || '00:00') ? shift(d, 1) : d, w.end)
        : epoch(shift(d, 1))
      if (!s.start || s.flex) {
        if (
          Math.max(start, lo, now) <= deadline &&
          Math.max(start, lo, now) < Math.min(end, hi)
        )
          return true
      } else if (start >= lo && start < hi && end <= hi) return true
    }
  }
  return false
}
export function distance(a?: Partial<Station>, b?: Partial<Station>) {
  if (!a?.lat || !a.lng || !b?.lat || !b.lng) return undefined
  const r = Math.PI / 180
  const z =
    Math.sin(((a.lat - b.lat) * r) / 2) ** 2 +
    Math.cos(a.lat * r) *
      Math.cos(b.lat * r) *
      Math.sin(((a.lng - b.lng) * r) / 2) ** 2
  return Math.round(12742000 * Math.asin(Math.sqrt(z)))
}
export function status(e: Event, now = Date.now()) {
  if (e.booking_deadline && Date.parse(e.booking_deadline) < now)
    return 'closed'
  if (!e.booking_evidence || !fresh(e.verified_at, now)) return 'unknown'
  return e.booking_status
}
export interface Result {
  e: Event
  s: Session
  matches: Session[]
  meters?: number
  rank: number
  checks: string[]
  why: string[]
  soft: string[]
}
export function search(
  events: Event[],
  q: SearchIntent,
  stations: Station[],
  t: Tr,
  now = Date.now(),
  saved: string[] = [],
) {
  const from = stations.find((x) => x.id === q.station)
  const out: Result[] = []
  const today = day(now)
  for (const e of events) {
    if (!allowed(e, q, today)) continue
    if (
      ['cancelled', 'postponed'].includes(e.cancellation_state) ||
      (q.selectedDistricts.length !== districts.length &&
        (!e.district || !q.selectedDistricts.includes(e.district)))
    )
      continue
    if (
      q.q.trim() &&
      ![
        e.title,
        e.title_en,
        e.venue,
        e.venue_en,
        e.organizer,
        e.description,
        e.description_en,
        e.address,
        e.district,
      ].some(
        (v) =>
          v &&
          (v.toLowerCase().includes(q.q.trim().toLowerCase()) ||
            t(v).toLowerCase().includes(q.q.trim().toLowerCase())),
      )
    )
      continue
    if (
      q.categories.length &&
      !q.categories.some((c) => e.categories.includes(c))
    )
      continue
    const checks: string[] = [],
      why: string[] = [],
      soft: string[] = []
    const cost =
      e.ticket_price_min === undefined
        ? undefined
        : e.ticket_price_min * q.people
    if (
      (q.free && e.free_status !== 'yes') ||
      (cost !== undefined && cost > q.budget)
    )
      continue
    if (cost === undefined) checks.push(t('票價', 'Price'))
    if (q.allCosts) checks.push(t('交通及雜費', 'Fares & extras'))
    if (e.free_status === 'yes') why.push(t('已標示免費', 'Listed free'))
    else if (cost !== undefined)
      why.push(t('最低票價符合預算', 'Lowest tier fits'))
    if (q.booking === 'open' && status(e, now) !== 'open') continue
    if (q.booking === 'yes' || q.booking === 'no') {
      if (e.booking_required === 'unknown')
        checks.push(t('預約要求', 'Booking requirement'))
      else if (e.booking_required !== q.booking) continue
      else why.push(t('預約條件相符', 'Booking preference'))
    }
    if (q.noAccount && e.account === 'yes') continue
    if (q.noAccount && e.account !== 'no')
      checks.push(t('帳戶要求', 'Account rules'))
    if (q.deadline || q.advance) {
      if (!e.booking_deadline) checks.push(t('報名截止', 'Deadline'))
      else if (
        (q.deadline && day(Date.parse(e.booking_deadline)) > q.deadline) ||
        Date.parse(e.booking_deadline) < now + q.advance * 86400000
      )
        continue
    }
    if (q.accessible && !e.accessibility)
      checks.push(t('無障礙', 'Accessibility'))
    const meters = distance(from, e)
    if (q.travel)
      soft.push(t('車程未知，保留結果', 'Travel time unknown, result retained'))
    if (q.walking) {
      if (
        q.transport.length === 1 &&
        q.transport[0] === 'walk' &&
        meters !== undefined &&
        meters > q.walking
      )
        continue
      checks.push(t('實際步程', 'Walking route'))
    }
    if (q.station && meters !== undefined)
      why.push(t('有距離參考', 'Distance available'))
    if (q.transport.length) soft.push(t('交通方式待確認', 'Mode unverified'))
    for (const k of ['language', 'space', 'social', 'mood'] as const)
      if (q[k] !== 'any') {
        const v = t(
          { language: '語言', space: '環境', social: '社交', mood: '氣氛' }[k],
          k,
        )
        if (e[k] === q[k]) why.push(v + ' ✓')
        else
          soft.push(
            v + (e[k] ? t('不符', ' mismatch') : t('未核實', ' unknown')),
          )
      }
    const matches = candidates(e, q, today).filter((s) => {
      if (!fit(s, q.slots, now)) return false
      const { start, end } = bounds(s)
      return (
        !q.duration || !s.end || s.flex || end - start <= q.duration * 60000
      )
    })
    if (!matches.length) continue
    if (exhibit(e)) {
      if (!e.exhibition_end_date && e.event_type !== 'permanent')
        checks.push(t('結束日期未公布', 'End date unannounced'))
      if (e.date_conflicts?.length)
        checks.push(t('展期資料有差異', 'Conflicting dates'))
    }
    const s = matches[0],
      { start } = bounds(s)
    if (
      (q.slots.some((w) => w.start || w.end) || q.duration) &&
      (!s.start || !s.end || s.estimated)
    )
      checks.push(t('完整時間', 'Full timing'))
    if (!s.start) checks.push(t('開放時間', 'Hours'))
    if (q.selectedDistricts.length !== districts.length)
      why.push(t('位於所選行政區', 'Selected district'))
    if (q.slots.length) why.push(t('日期符合', 'Date fits'))
    if (q.categories.length) why.push(t('興趣符合', 'Interest match'))
    if (e.confidence >= 80) why.push(t('資料較完整', 'More complete record'))
    if (e.data_freshness === 'stale' || !fresh(e.fetched_at, now))
      checks.push(t('來源過期', 'Stale source'))
    const w = q.weights
    const rank =
      w.time / (1 + Math.max(0, start - now) / 604800000) +
      w.cost * (cost === undefined ? 0 : 1 - cost / Math.max(1, q.budget)) +
      w.evidence *
        (e.confidence / 100 +
          (e.verification_status === 'third_party' ? -0.12 : 0) +
          (e.data_freshness === 'stale' || !fresh(e.fetched_at, now)
            ? -0.35
            : 0) +
          (status(e, now) === 'open' ? 0.1 : 0)) +
      w.distance * (meters === undefined ? 0 : 1 / (1 + meters / 2000)) +
      w.interest *
        (q.categories.filter((c) => e.categories.includes(c)).length +
          Number(saved.includes(e.id)) -
          0.15 * soft.length)
    out.push({
      e,
      s,
      matches,
      rank,
      meters,
      checks: [...new Set(checks)],
      why,
      soft,
    })
  }
  const value = (r: Result) =>
    q.sort === 'closing'
      ? r.e.exhibition_end_date
        ? Date.parse(r.e.exhibition_end_date)
        : Infinity
      : q.sort === 'newest'
        ? r.e.exhibition_start_date && r.e.exhibition_start_date <= today
          ? -Date.parse(r.e.exhibition_start_date)
          : Infinity
        : q.sort === 'price'
          ? (r.e.ticket_price_min ?? Infinity)
          : q.sort === 'distance'
            ? (r.meters ?? Infinity)
            : q.sort === 'soon'
              ? bounds(r.s).start
              : q.sort === 'trust'
                ? -r.e.confidence
                : q.sort === 'easy'
                  ? Number(r.e.booking_required !== 'no')
                  : -r.rank
  out.sort(
    (a, b) =>
      (['closing', 'newest'].includes(q.sort)
        ? 0
        : Number(!!a.checks.length) - Number(!!b.checks.length)) ||
      value(a) - value(b) ||
      b.rank - a.rank ||
      a.e.id.localeCompare(b.e.id),
  )
  // Interleave the best record from each provider, within each evidence band.
  if (q.sort !== 'match') return out
  return [false, true].flatMap((pending) => {
    const seen = new Set<string>(),
      lead: Result[] = [],
      rest: Result[] = []
    for (const r of out) {
      if (Boolean(r.checks.length) !== pending) continue
      if (seen.has(r.e.source_name)) rest.push(r)
      else {
        seen.add(r.e.source_name)
        lead.push(r)
      }
    }
    return [...lead, ...rest]
  })
}
