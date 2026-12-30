import {
  day,
  shift,
  stamp,
  type EventData,
  type Tr,
  type Station,
  type SearchIntent,
} from './model.ts'
import { status } from './search.ts'
export function availability(e: EventData, t: Tr, now = Date.now()) {
  return {
    unknown: t('餘票或名額未核實', 'Availability unverified'),
    open: t('已核實開放', 'Verified open'),
    closed: t('已截止', 'Closed'),
    sold_out: t('已售罄', 'Sold out'),
    not_open: t('尚未開放登記', 'Registration not open'),
    waitlist: t('候補', 'Waitlist'),
  }[status(e, now)]
}
export function safeUrl(raw?: string) {
  if (!raw) return
  try {
    const u = new URL(raw)
    if (
      u.protocol === 'https:' &&
      !u.username &&
      !u.password &&
      !u.port &&
      /^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(u.hostname) &&
      !/\.(local|internal|localhost|test|example|invalid)$/.test(u.hostname)
    )
      return u.href
  } catch {
    return
  }
}
export function verifiedLink(raw?: string) {
  const u = safeUrl(raw)
  return u &&
    /^https:\/\/www\.urbtix\.hk\/(?:event-detail\/\d+\/?|performance-detail\?eventId=\d+&performanceId=\d+)$/.test(
      u,
    )
    ? u
    : undefined
}
export function bookingReply(
  e: EventData,
  t: Tr,
  tomorrow = false,
  now = Date.now(),
) {
  const deadline = e.booking_deadline
  const when = tomorrow ? shift(day(now), 1) : day(now)
  const note = !deadline
    ? t('截止日期未核實', 'Deadline unverified')
    : day(Date.parse(deadline)) < when || Date.parse(deadline) < now
      ? t('報名已截止', 'Deadline passed')
      : t('截止日期符合，請留意截止時間', 'Within date, check the exact cutoff')
  return note + ' · ' + stamp(deadline) + ' · ' + availability(e, t, now)
}
export const locationOf = (e: EventData) =>
  e.space === 'online'
    ? undefined
    : e.lat && e.lng
      ? e.lat + ',' + e.lng
      : e.address || (e.venue && e.venue + ' Hong Kong')
export function routeLink(
  e: EventData,
  q: SearchIntent,
  stations: Station[],
  from?: EventData,
) {
  const dest = locationOf(e)
  if (!dest) return
  const s = stations.find((x) => x.id === q.station)
  const origin = from ? locationOf(from) : s ? s.name + '港鐵站 Hong Kong' : ''
  const search = new URLSearchParams({ api: '1', destination: dest })
  if (origin) search.set('origin', origin)
  if (q.transport.length)
    search.set(
      'travelmode',
      q.transport.length === 1 && q.transport[0] === 'walk'
        ? 'walking'
        : 'transit',
    )
  return 'https://www.google.com/maps/dir/?' + search
}
export function download(
  name: string,
  text: string,
  type = 'application/json',
) {
  const url = URL.createObjectURL(
    new Blob([text], { type: type + ';charset=utf-8' }),
  )
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}
export interface Suggestion {
  url: string
  title: string
  date: string
  price: string
  venue: string
}
export function extract(raw: string): Suggestion | undefined {
  const url = safeUrl(raw)
  if (!url) return
  const u = new URL(url),
    p = u.searchParams
  const date = p.get('date') || p.get('startDate') || ''
  const title =
    p.get('title') ||
    p.get('name') ||
    u.pathname.split('/').filter(Boolean).at(-1)?.replaceAll('-', ' ') ||
    ''
  return {
    url,
    title: title.slice(0, 140),
    date: /^\d{4}-\d\d-\d\d$/.test(date) ? date : '',
    price: p.get('price')?.slice(0, 40) || '',
    venue: p.get('venue')?.slice(0, 130) || '',
  }
}
