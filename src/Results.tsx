import { evidence, portals, discovery } from './discovery.ts'
import { availability, safeUrl, verifiedLink } from './links.ts'
import { useState, useEffect, type ReactNode } from 'react'
import { ArrowDownUp, CalendarDays, MapPin, ExternalLink } from 'lucide-react'
import {
  fresh,
  stamp,
  options,
  keys,
  pick,
  labels,
  initial,
  type EventData,
  type Session,
  type Tr,
} from './model.ts'
import type { Props } from './Filters.tsx'
import type { Result } from './search.ts'
import { exhibit } from './lifecycle.ts'
import { Period } from './Period.tsx'
import { Print } from './Print.tsx'
export const title = (e: EventData, t: Tr) =>
  t('原文', 'en') === 'en' && e.title_en ? e.title_en : e.title
export const venue = (e: EventData, t: Tr) =>
  t(e.venue || '地點未核實', e.venue_en || e.venue || 'Venue unverified')
export function timing(s: Session, t: Tr) {
  return (
    s.date +
    ' · ' +
    (s.start || t('時間未核實', 'Time unverified')) +
    (s.end
      ? '–' +
        (s.estimated ? '≈' : '') +
        s.end +
        (s.start && s.end < s.start ? ' +1' : '')
      : '')
  )
}
export function money(e: EventData, t: Tr) {
  if (
    exhibit(e) &&
    e.price_text &&
    e.price_text.startsWith('HK$') &&
    e.ticket_price_min == null
  ) {
    return e.price_text
      .replace('concessions apply', t('另有優惠', 'concessions apply'))
      .replace('adult', t('成人', 'adult'))
      .replace('concession', t('優惠', 'concession'))
      .replace('Wed', t('週三', 'Wed'))
  }
  const a = e.ticket_price_min,
    b = e.ticket_price_max
  return e.free_status === 'yes'
    ? t('免費', 'Free')
    : a == null
      ? t('票價未核實', 'Price unverified')
      : 'HK$' + a + (b != null && b > a ? '–' + b : '')
}
export const reserve = (e: EventData, t: Tr) =>
  e.booking_required === 'no'
    ? t('無需預約', 'No booking')
    : e.booking_required === 'yes'
      ? t('需預約', 'Booking required')
      : t('預約未核實', 'Booking unverified')
export function Card({
  r,
  t,
  open,
  actions,
  mark,
  active,
}: {
  r: Result
  t: Tr
  open?: (r: Result) => void
  actions?: ReactNode
  mark?: ReactNode
  active?: boolean
}) {
  const { e, s, why, checks, soft, meters } = r
  return (
    <article
      id={'card-' + e.id}
      className={'event surface ' + (active ? 'active' : '')}
    >
      <Print e={e} t={t} />
      <div className="row between badgebar">
        <span className="tag">{pick(t, labels[e.categories[0]])}</span>
        {mark}
      </div>
      <h3>
        {open ? (
          <button onClick={() => open(r)}>{title(e, t)}</button>
        ) : (
          title(e, t)
        )}
      </h3>
      <Period e={e} s={s} t={t} />
      <p>
        <CalendarDays />
        {timing(s, t)}
      </p>
      <p>
        <MapPin />
        {venue(e, t)}
        {meters !== undefined ? ' · ' + meters + t(' 米直線', ' m direct') : ''}
      </p>
      <div className="row between rate">
        <strong>{money(e, t)}</strong>
        <small>{reserve(e, t)}</small>
      </div>
      <details>
        <summary>
          {t('推薦依據', 'Why this event')} · {e.confidence}/100
        </summary>
        <small>
          {[...why, ...soft].join(' · ') ||
            t('日期及地點資料', 'Date and venue records')}
        </small>
      </details>
      {!!checks.length && (
        <small className="warn">
          {t('待核實', 'Check')} · {checks.join('、')}
        </small>
      )}
      <small className="evidence">
        {evidence(e, t)} · {availability(e, t)}
      </small>
      <div className="by">
        <a href={e.source_url} target="_blank" rel="noreferrer">
          {e.source_name}
          {e.also_from?.map((n) => ' + ' + n)}
          <ExternalLink />
        </a>{' '}
        · {stamp(e.fetched_at)}{' '}
        {fresh(e.fetched_at) && e.data_freshness !== 'stale'
          ? ''
          : t('已過期', 'Stale')}
        <div className="wrap">
          {safeUrl(e.official_url) && (
            <a href={e.official_url} target="_blank" rel="noreferrer">
              {t('官方頁面', 'Official page')} ↗
            </a>
          )}
          {verifiedLink(s.url || e.booking_url) && (
            <a href={s.url || e.booking_url} target="_blank" rel="noreferrer">
              {t('官方票務', 'Ticketing')} ↗
            </a>
          )}
        </div>
      </div>
      {actions}
    </article>
  )
}
type Listing = Props & {
  rows: Result[]
  view?: ReactNode
  above?: ReactNode
  card?: (r: Result) => ReactNode
  timeline?: boolean
}
export function Results({
  t,
  q,
  patch,
  stations,
  rows,
  view,
  above,
  card,
  timeline,
}: Listing) {
  const [limit, set] = useState(12)
  useEffect(() => set(12), [q])
  const chronological = ['closing', 'newest'].includes(q.sort)
  const verified = chronological ? rows : rows.filter((r) => !r.checks.length),
    pending = chronological ? [] : rows.filter((r) => r.checks.length)
  return (
    <>
      <div className="bar wrap between">
        <h2>
          {t('探索活動', 'Explore events')}{' '}
          <span className="count">{rows.length}</span>
        </h2>
        <div className="row">
          <label className="sort">
            <ArrowDownUp />
            <select
              aria-label={t('排序', 'Sort')}
              value={q.sort}
              onChange={(e) => patch({ sort: e.target.value })}
            >
              {keys(options.sort).map((k) => (
                <option key={k} value={k}>
                  {pick(t, options.sort[k])}
                </option>
              ))}
            </select>
          </label>
          {view}
        </div>
      </div>
      {above}
      {q.sort === 'distance' &&
        !stations.find((s) => s.id === q.station)?.lat && (
          <p className="notice">
            {t(
              '請選擇有參考座標的出發站以比較距離。',
              'Choose an origin with coordinates to compare distances.',
            )}
          </p>
        )}
      {q.station && (
        <small>
          {t(
            '距離按同名交通站點直線計算，實際路線待核實。',
            'Direct distance from a same-name transport stop. Route unverified.',
          )}{' '}
          {stations.find((s) => s.id === q.station)?.reference || '—'}
        </small>
      )}
      {!q.selectedDistricts.length ? (
        <p className="notice" role="alert">
          {t('請先選擇地區或行政區', 'Select a region or district first')}
        </p>
      ) : (
        rows.length < 5 && (
          <div className="notice">
            <strong>
              {t('本地資料庫覆蓋有限', 'Limited database coverage')}
            </strong>
            <p>
              {t(
                '可放寬日期、地區或預算。',
                'Try a wider date range, area or budget.',
              )}{' '}
              {!discovery.live &&
                t(
                  '即時搜尋尚未連接，以下連結會開啟外部平台。',
                  'Live discovery is offline. These links open external platforms.',
                )}
            </p>
            <div className="wrap">
              {portals(q.categories, t).map(([name, url]) => (
                <a key={url} target="_blank" rel="noreferrer" href={url}>
                  {name} ↗
                </a>
              ))}
            </div>
          </div>
        )
      )}
      {!verified.length && !!q.selectedDistricts.length && (
        <div className="surface">
          <h3>{t('沒有完全符合的活動', 'No exact matches')}</h3>
          <p>
            {t(
              '可移除時段或類型，亦可查閱下方待核實的項目。',
              'Try removing a time or category, or review pending records.',
            )}
          </p>
          <div className="wrap">
            {q.slots.length > 0 && (
              <button className="outline" onClick={() => patch({ slots: [] })}>
                {t('不限日期', 'Any date')}
              </button>
            )}
            <button className="primary" onClick={() => patch(initial)}>
              {t('重設全部', 'Reset all')}
            </button>
          </div>
        </div>
      )}
      {[verified, pending].map(
        (list, i) =>
          list.length > 0 && (
            <section key={i}>
              {i === 1 && (
                <h3 className="uncertain">
                  {t('需進一步核實', 'Needs verification')} · {list.length}
                </h3>
              )}
              <div className={timeline ? 'timeline' : 'grid'}>
                {list.slice(0, limit).map((r) => (
                  <div key={r.e.id}>
                    {card ? card(r) : <Card {...{ r, t }} />}
                  </div>
                ))}
              </div>
              {list.length > limit && (
                <button
                  className="outline wide"
                  onClick={() => set(limit + 12)}
                >
                  {t('顯示更多', 'Load more')} · {list.length - limit}
                </button>
              )}
            </section>
          ),
      )}
    </>
  )
}
