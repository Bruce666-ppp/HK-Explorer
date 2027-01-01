import { lazy, Suspense, useState, type ReactNode } from 'react'
import { evidence } from './discovery.ts'
import { exhibit, visits } from './lifecycle.ts'
import { Period } from './Period.tsx'
import { Bookmark, Copy, ExternalLink, MapPin } from 'lucide-react'
import { Modal } from './ui.tsx'
import { money, reserve, timing, title, venue } from './Results.tsx'
import { bookingReply, routeLink, safeUrl, verifiedLink } from './links.ts'
import { fresh, labels, pick, stamp, type Session } from './model.ts'
import type { Result } from './search.ts'
import type { Props } from './Filters.tsx'
export const MapPanel = lazy(() => import('./MapPanel.tsx'))
export function External({
  url,
  children,
  primary = false,
}: {
  url?: string
  children: ReactNode
  primary?: boolean
}) {
  const href = safeUrl(url)
  return href ? (
    <a
      className={primary ? 'primary' : 'outline'}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
    >
      {children}
      <ExternalLink />
    </a>
  ) : null
}
export function Details({
  r,
  t,
  q,
  stations,
  close,
  save,
  saved,
  actions,
  explanation,
}: Props & {
  explanation: ReactNode
  r: Result
  close: () => void
  save: () => void
  saved: boolean
  actions?: (s: Session) => ReactNode
}) {
  const { e } = r
  const [expanded, expand] = useState(false)
  const sessions = exhibit(e)
    ? [...new Set(e.sessions.map((v) => v.date))].flatMap((d) => visits(e, d))
    : [...e.sessions]
  for (const item of r.matches) {
    const index = sessions.findIndex(
      (v) => v.date === item.date && v.start === item.start,
    )
    if (index < 0) sessions.push(item)
    else sessions[index] = item
  }
  const [sel, choose] = useState(sessions.indexOf(r.s)),
    [reply, answer] = useState(''),
    [copied, copy] = useState(''),
    [question, ask] = useState('')
  const s = sessions[sel] || r.s
  const book = verifiedLink(s.url) || verifiedLink(e.booking_url),
    unknown = t('未核實', 'Unverified')
  const info = [
    [t('地址', 'Address'), t(e.address || unknown, e.address_en)],
    [t('主辦方', 'Organizer'), e.organizer ? t(e.organizer) : unknown],
    [
      t('語言', 'Language'),
      e.language === 'yue'
        ? t('粵語', 'Cantonese')
        : e.language === 'zh'
          ? t('普通話', 'Mandarin')
          : e.language === 'en'
            ? t('英語', 'English')
            : unknown,
    ],
    [t('無障礙', 'Accessibility'), e.accessibility || unknown],
    [
      t('開放時間', 'Opening hours'),
      e.hours ? t(e.hours, e.hours_en) : unknown,
    ],
    [t('休館安排', 'Closures'), e.closures ? t(e.closures) : unknown],
    [t('日期原文', 'Source schedule'), e.original_text || timing(s, t)],
    [
      t('分類依據', 'Category basis'),
      [
        t('標題、描述、來源與分類', 'Title, description, source & code'),
        e.category_evidence,
      ].join(' · '),
    ],
    [t('來源記錄', 'Record'), e.raw_source_reference],
    [
      t('最近抓取', 'Last fetched'),
      stamp(e.fetched_at) +
        ' HKT · ' +
        (fresh(e.fetched_at) && e.data_freshness !== 'stale'
          ? t('近期', 'Recent')
          : t('過期', 'Stale')),
    ],
    [t('來源狀態', 'Source status'), evidence(e, t)],
    [t('最近核對原頁', 'Source page checked'), stamp(e.last_verified_at)],
    [t('票務核實', 'Availability checked'), stamp(e.verified_at)],
  ]
  return (
    <Modal title={t('活動詳情', 'Event details')} close={close}>
      <div className="detail">
        <div className="wrap">
          {e.categories.map((c) => (
            <span className="tag" key={c}>
              {pick(t, labels[c])}
            </span>
          ))}
          <small>
            {e.source_name} · {evidence(e, t)}
          </small>
        </div>
        <h2>{title(e, t)}</h2>
        <Period e={e} s={s} t={t} detail />
        <p>
          <MapPin /> {venue(e, t)}
        </p>
        {e.description && <p>{t(e.description, e.description_en)}</p>}
        {explanation}
        <label>
          {t('所有場次 · 香港時間', 'All sessions · Hong Kong time')}
          <select
            value={sel}
            onChange={(x) => {
              choose(+x.target.value)
              copy('')
              answer('')
            }}
          >
            {sessions.map((v, i) => (
              <option key={i} value={i}>
                {r.matches.includes(v) ? '✓ ' : ''}
                {timing(v, t)}
              </option>
            ))}
          </select>
        </label>
        <small>
          ✓ {t('符合目前日期篩選', 'In current date selection')} ·{' '}
          {s.flex
            ? t(
                '展覽時段，請核對開放安排',
                'Exhibition window, confirm opening hours',
              )
            : !s.start || !s.end
              ? t('完整時間未核實', 'Full timing unverified')
              : s.estimated
                ? t(
                    '結束時間按節目時長推算',
                    'End estimated from programme duration',
                  )
                : t('以主辦方最新安排為準', 'Check with organizer')}
        </small>
        {!r.matches.includes(s) && (
          <p className="warn">
            {t(
              '場次可能已過或超出目前篩選',
              'May be past or outside your filters',
            )}
          </p>
        )}
        <section className="notice">
          <div className="wrap between">
            <h3>{money(e, t)}</h3>
            <b>{reserve(e, t)}</b>
          </div>
          {!s.start && (
            <p className="warn">
              {t(
                '只有公布日期或展期，當日是否有場次須向主辦方核對。',
                'Only a date or date span is published. Check the actual session with the organizer.',
              )}
            </p>
          )}
          {e.price_text &&
            !(
              exhibit(e) &&
              e.price_text.startsWith('HK$') &&
              e.ticket_price_min == null
            ) && <p>{t(e.price_text)}</p>}
          {e.booking_evidence && (
            <p>
              {t('原文', 'Evidence')} · {t(e.booking_evidence)}
            </p>
          )}
          <p>{bookingReply(e, t)}</p>
          <div className="wrap">
            <External primary url={book}>
              {t('查看官方票務', 'Official ticket page')}
            </External>
            {book && (
              <button
                className="outline"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(book)
                    copy(t('已複製', 'Copied'))
                  } catch {
                    copy(book)
                  }
                }}
              >
                <Copy />
                {t('複製連結', 'Copy link')}
              </button>
            )}
            <External
              url={e.official_url !== book ? e.official_url : undefined}
            >
              {t('活動網站', 'Event website')}
            </External>
          </div>
          {copied && <span role="status">{copied}</span>}
          <p>
            {t(
              '前往票務頁、收藏或加入行程均不代表已報名。',
              'Links, bookmarks and plans do not confirm a booking.',
            )}
          </p>
          <form
            className="row"
            onSubmit={(x) => {
              x.preventDefault()
              answer(
                reserve(e, t) +
                  ' · ' +
                  bookingReply(e, t, /明天|tomorrow/i.test(question)) +
                  ' · ' +
                  (book || e.official_url || e.source_url),
              )
            }}
          >
            <input
              aria-label={t('查詢報名', 'Booking question')}
              value={question}
              onChange={(e) => ask(e.target.value)}
              placeholder={t(
                '明天還來得及報名嗎？',
                'Can I register tomorrow?',
              )}
            />
            <button className="primary">{t('查詢', 'Ask')}</button>
          </form>
          {reply && <p role="status">{reply}</p>}
        </section>
        <div className="wrap">
          <button className="outline" aria-pressed={saved} onClick={save}>
            <Bookmark />
            {saved ? t('已收藏', 'Saved') : t('收藏', 'Save')}
          </button>
          <External url={routeLink(e, q, stations)}>
            {t('外部路線規劃', 'Plan route')}
          </External>
          {actions?.(s)}
        </div>
        <details onToggle={(ev) => expand(ev.currentTarget.open)}>
          <summary>{t('場地地圖', 'Venue map')}</summary>
          <Suspense fallback="…">
            {expanded && <MapPanel events={[e]} t={t} />}
          </Suspense>
        </details>
        <dl>
          {info.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <div className="wrap">
          {[e.source_url, ...(e.links || []), e.venue_source].map(
            (url, index) =>
              url && (
                <External key={url} url={url}>
                  {url === e.venue_source
                    ? t('場地目錄', 'Directory')
                    : index === 0
                      ? e.source_name
                      : e.also_from?.[index - 1] ||
                        t('其他來源', 'Other source')}
                </External>
              ),
          )}
        </div>
      </div>
    </Modal>
  )
}
