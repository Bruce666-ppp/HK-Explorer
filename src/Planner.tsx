import { useState, Suspense, useRef } from 'react'
import {
  GripVertical,
  ArrowUp,
  ArrowDown,
  Plus,
  CalendarPlus,
  Trash2,
  Route,
} from 'lucide-react'
import type { AppProps } from './main.tsx'
import { money, title, venue, timing } from './Results.tsx'
import { MapPanel, External } from './Details.tsx'
import { download } from './links.ts'
import {
  calendar,
  createStop,
  interval,
  itineraryDate,
  key,
  review,
  suggestions,
  transit,
  type Extras,
  type Stop,
} from './plan.ts'
import type { Result } from './search.ts'
import { bounded } from './Filters.tsx'
import { day, stamp } from './model.ts'
type Props = AppProps & {
  rows: Result[]
  plan: Stop[]
  store: (p: Stop[]) => void
  extra: Extras
  cost: (e: Extras) => void
  open: (r: Result) => void
  all: Result[]
}
export function Planner({
  plan,
  store,
  extra,
  cost,
  rows,
  data,
  q,
  t,
  patch,
  stations,
  open,
  all,
}: Props) {
  const [mode, set] = useState('fun'),
    [date, choose] = useState(itineraryDate(plan, rows))
  const drag = useRef<number | null>(null)
  const report = review(plan, data.events, q, extra, t)
  const alter = (i: number, p: Partial<Stop>) =>
    store(plan.map((x, k) => (i === k ? { ...x, ...p } : x)))
  const move = (i: number, to: number) => {
    if (to < 0 || to >= plan.length) return
    const a = [...plan]
    a.splice(to, 0, a.splice(i, 1)[0])
    store(a)
  }
  const proposed = suggestions(plan, rows, data.events, q, extra, mode, date, t)
  const num = (
    tc: string,
    en: string,
    value: number | null,
    fn: (v: number | null) => void,
    max = 10000,
    min = 0,
  ) => (
    <label>
      {t(tc, en)}
      <input
        type="number"
        min={min}
        max={max}
        placeholder={t('未知', 'Unknown')}
        value={value ?? ''}
        onChange={(a) =>
          fn(a.target.value === '' ? null : bounded(a.target.value, max, min))
        }
      />
    </label>
  )
  const exportable =
    !!plan.length && !report.legs.some((l) => l.warnings.length)
  return (
    <div className="planner stack">
      <div className="wrap between">
        <h2>
          <Route />
          {t('我的行程', 'My itinerary')} · {plan.length}
        </h2>
        <div className="wrap">
          <a href="#discover" className="outline">
            <Plus />
            {t('加入活動', 'Find events')}
          </a>
          <button
            disabled={!exportable}
            className="primary"
            onClick={() =>
              download(
                'HK-Explorer.ics',
                calendar(plan, data.events),
                'text/calendar',
              )
            }
          >
            <CalendarPlus />
            {t('匯出日曆', 'Export ICS')}
          </button>
        </div>
      </div>
      <div className="plannergrid">
        <div className="stack">
          {!plan.length && (
            <section className="surface">
              <h3>{t('從一場活動開始', 'Start with one event')}</h3>
              <p>
                {t(
                  '在活動詳情選擇場次，或從下方建議加入。',
                  'Pick a session from event details or add a suggestion below.',
                )}
              </p>
            </section>
          )}
          {report.legs.map(({ x, e, s, start, end, warnings, unknown }, i) => {
            const prev = data.events.find((v) => v.id === plan[i - 1]?.id)
            const meters = transit.direct(
              prev || stations.find((v) => v.id === q.station),
              e,
            )
            const r = all.find((r) => r.e.id === x.id)
            return (
              <section
                className="surface leg"
                key={x.id + '-' + i}
                draggable
                onDragStart={() => (drag.current = i)}
                onDragOver={(a) => a.preventDefault()}
                onDrop={(a) => {
                  a.preventDefault()
                  if (drag.current != null) move(drag.current, i)
                  drag.current = null
                }}
                onDragEnd={() => (drag.current = null)}
              >
                <div className="row between">
                  <strong className="row">
                    <GripVertical />
                    {i + 1} · {x.date}
                  </strong>
                  <div className="row">
                    <button
                      className="icon"
                      disabled={!i}
                      aria-label={t('往上移', 'Move up')}
                      onClick={() => move(i, i - 1)}
                    >
                      <ArrowUp />
                    </button>
                    <button
                      className="icon"
                      disabled={i === plan.length - 1}
                      aria-label={t('往下移', 'Move down')}
                      onClick={() => move(i, i + 1)}
                    >
                      <ArrowDown />
                    </button>
                    <button
                      className="icon"
                      aria-label={t('移除行程項目', 'Remove stop')}
                      onClick={() => store(plan.filter((_, j) => j !== i))}
                    >
                      <Trash2 />
                    </button>
                  </div>
                </div>
                {e && r ? (
                  <>
                    <h3>
                      <button onClick={() => open({ ...r, s: s || r.s })}>
                        {title(e, t)}
                      </button>
                    </h3>
                    <p>
                      {venue(e, t)} · {money(e, t)}
                    </p>
                    <label>
                      {t('切換場次', 'Change session')}
                      <select
                        value={s ? key(s) : ''}
                        onChange={(a) => {
                          const b = e.sessions.find(
                            (v) => key(v) === a.target.value,
                          )
                          if (b)
                            alter(i, {
                              ...createStop(e, b, q),
                              fare: x.fare,
                              travel: x.travel,
                            })
                        }}
                      >
                        {!s && <option value="">—</option>}
                        {e.sessions.map((v) => (
                          <option key={key(v)} value={key(v)}>
                            {timing(v, t)}
                          </option>
                        ))}
                      </select>
                    </label>
                    {s?.flex && (
                      <small>
                        {t(
                          '展覽預設停留最多 60 分鐘，可修改。',
                          'Exhibition visits default to up to 60 min. Adjust below.',
                        )}
                      </small>
                    )}
                    <div className="two">
                      <label>
                        {t('到達', 'Arrival')}
                        <input
                          type="time"
                          value={x.arrival}
                          onChange={(a) =>
                            alter(i, { arrival: a.target.value })
                          }
                        />
                      </label>
                      {num(
                        '停留分鐘',
                        'Duration (min)',
                        x.minutes,
                        (minutes) => alter(i, { minutes }),
                        1439,
                        1,
                      )}
                      {num(
                        '前往本站分鐘',
                        'Travel here (min)',
                        x.travel,
                        (travel) => alter(i, { travel }),
                      )}
                      {num('全組車費 HK$', 'Group fare HK$', x.fare, (fare) =>
                        alter(i, { fare }),
                      )}
                    </div>
                    <div className="wrap between">
                      <small>
                        {Number.isFinite(start + end)
                          ? t('離開 ', 'Leave ') +
                            stamp(new Date(end).toISOString())
                          : '—'}
                        {meters != null
                          ? ' · ' + meters + t(' 米直線', ' m direct')
                          : ''}
                      </small>
                      <External url={transit.link(e, q, stations, prev)}>
                        {t('查路線', 'Directions')}
                      </External>
                    </div>
                  </>
                ) : (
                  <b>{x.id}</b>
                )}
                {warnings.map((w) => (
                  <p className="warn" role="alert" key={w}>
                    {w}
                  </p>
                ))}
                {!!unknown.length && (
                  <small>
                    {t('待核實', 'Check')} · {unknown.join(' / ')}
                  </small>
                )}
              </section>
            )
          })}
          <section className="surface">
            <h3>{t('可加入的下一站', 'Suggested next stops')}</h3>
            <p>
              {t(
                '依目前篩選及順序列出，不會取代已排項目。交通未核實。',
                'Based on filters and current order. Transfers unverified. Existing stops are preserved.',
              )}
            </p>
            <div className="two">
              <label>
                {t('建議日期', 'Date')}
                <input
                  type="date"
                  value={date}
                  min={day()}
                  onChange={(e) => choose(e.target.value)}
                />
              </label>
              <label>
                {t('偏好', 'Priority')}
                <select value={mode} onChange={(e) => set(e.target.value)}>
                  <option value="fun">{t('最好玩', 'Best match')}</option>
                  <option value="cost">{t('最省錢', 'Cheapest')}</option>
                  <option value="near">
                    {t('最少移動', 'Least distance')}
                  </option>
                </select>
              </label>
            </div>
            {proposed.map(({ x, r }) => (
              <div className="notice row between" key={x.id}>
                <div>
                  <button
                    onClick={() =>
                      open({
                        ...r,
                        s: r.matches.find((v) => key(v) === key(x)) || r.s,
                      })
                    }
                  >
                    {title(r.e, t)}
                  </button>
                  <br />
                  {x.arrival} · {money(r.e, t)}
                </div>
                <button
                  className="icon"
                  aria-label={t('加入建議', 'Add suggestion')}
                  onClick={() => store([...plan, x])}
                >
                  <Plus />
                </button>
              </div>
            ))}
            {!proposed.length && (
              <p>
                {t(
                  '沒有時間和票價均符合的候選。請改日期或手動加入待核實項目。',
                  'No compatible known-price sessions. Try another day or review uncertain events.',
                )}
              </p>
            )}
          </section>
        </div>
        <div className="stack">
          <section className="surface">
            <h3>{t('預算與緩衝', 'Budget & buffers')}</h3>
            <div className="two">
              {num(
                '緩衝分鐘',
                'Buffer (min)',
                q.buffer,
                (v) => patch({ buffer: v || 0 }),
                240,
              )}
              {num(
                '票數',
                'Party size',
                q.people,
                (v) => patch({ people: v || 1 }),
                100,
                1,
              )}
              {num('回程車費 HK$', 'Return fare HK$', extra.back, (back) =>
                cost({ ...extra, back }),
              )}
              {num('其他支出 HK$', 'Other HK$', extra.other, (v) =>
                cost({ ...extra, other: v || 0 }),
              )}
            </div>
            {num(
              '預算 HK$',
              'Budget HK$',
              q.budget,
              (v) => patch({ budget: v || 0 }),
              1000,
            )}
            <label className="tick">
              <input
                type="checkbox"
                checked={q.allCosts}
                onChange={() => patch({ allCosts: !q.allCosts })}
              />
              {t('包含交通及其他支出', 'Include travel & extras')}
            </label>
            <p>
              {t('已知門票', 'Known tickets')} · HK${report.low}
              {report.high > report.low ? '–' + report.high : ''}
              {report.ticketsMissing ? ' + ?' : ''}
              <br />
              {t('已填交通費', 'Entered fares')} · HK${report.fares}
              {report.travelMissing ? ' + ?' : ''}
            </p>
            <b>
              {t('預算內已知最低支出', 'Known minimum')} · HK${report.minimum}
              {report.uncertain ? ' + ?' : ''}
            </b>
            {report.possible && (
              <p className="warn">
                {report.over
                  ? t('已超出預算', 'Over budget')
                  : t('部分票價可能超支', 'Some ticket tiers exceed budget')}
              </p>
            )}
            {report.travelMissing && (
              <p>
                {t(
                  '車費未齊，行程總費用未核實。',
                  'Missing fares. Trip total unverified.',
                )}
              </p>
            )}
            {!exportable && !!plan.length && (
              <small>
                {t(
                  '請先處理時間衝突或缺失場次，才能匯出。',
                  'Resolve timing or session issues to export.',
                )}
              </small>
            )}
            {!!plan.length && (
              <button
                className="outline wide"
                onClick={() =>
                  store(
                    [...plan].sort(
                      (a, b) => interval(a).start - interval(b).start,
                    ),
                  )
                }
              >
                {t('按時間重新排列', 'Order by time')}
              </button>
            )}
          </section>
          {!!plan.length && (
            <Suspense fallback="…">
              <MapPanel
                events={report.legs.flatMap((l) => (l.e ? [l.e] : []))}
                t={t}
              />
            </Suspense>
          )}
        </div>
      </div>
    </div>
  )
}
