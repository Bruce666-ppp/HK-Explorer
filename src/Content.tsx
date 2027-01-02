import { Suspense, useEffect, useMemo, useState } from 'react'
import {
  Bookmark,
  Plus,
  Map as MapIcon,
  LayoutGrid,
  Clock3,
  Columns2,
  ArrowRight,
  MapPin,
  Download,
} from 'lucide-react'
import { Health } from './Health.tsx'
import { Modal, useLocal } from './ui.tsx'
import { search, type Result } from './search.ts'
import {
  Card,
  Results,
  money,
  reserve,
  title,
  timing,
  venue,
} from './Results.tsx'
import { Details, MapPanel, External } from './Details.tsx'
import { toggle, stamp, type Tr } from './model.ts'
import { download, extract, type Suggestion, availability } from './links.ts'
import type { AppProps } from './main.tsx'
import './workspace.css'
import { ModelPicker, Explain } from './LocalModel.tsx'
import { Planner } from './Planner.tsx'
import { createStop, key, emptyExtras, type Stop } from './plan.ts'
import { fit } from './search.ts'
import { Weather } from './Weather.tsx'

type Saved = Record<string, { status: number; tags: string }>
function ImportLink({
  t,
  items,
  put,
}: {
  t: Tr
  items: Suggestion[]
  put: (items: Suggestion[]) => void
}) {
  const [text, set] = useState(''),
    [draft, edit] = useState<Suggestion>(),
    [bad, fail] = useState(false)
  return (
    <section className="surface">
      <h3>{t('加入官方活動連結', 'Add an official event URL')}</h3>
      <small>
        {t(
          '只在本機讀取網址欄位。請核對建議值，所有提交均標為待核實。',
          'Reads URL fields locally. Review suggestions. All entries stay unverified.',
        )}
      </small>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault()
          const d = extract(text)
          edit(d)
          fail(!d)
        }}
      >
        <input
          aria-label={t('活動網址', 'Event URL')}
          value={text}
          onChange={(e) => set(e.target.value)}
          placeholder="https://…"
        />
        <button className="primary">{t('解析', 'Read')}</button>
      </form>
      {bad && (
        <p role="alert">
          {t('請輸入有效的 HTTPS 網址', 'Enter a public HTTPS URL')}
        </p>
      )}
      {draft && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            put([...items, draft])
            edit(undefined)
            set('')
          }}
        >
          {(['title', 'date', 'price', 'venue'] as const).map((k, i) => (
            <label key={k}>
              {t(['標題', '日期', '票價', '地點'][i], k)}
              <input
                type={k === 'date' ? 'date' : 'text'}
                required={!i}
                value={draft[k]}
                onChange={(e) => edit({ ...draft, [k]: e.target.value })}
              />
            </label>
          ))}
          <button className="primary wide">
            {t('確認並存入本機', 'Confirm and save locally')}
          </button>
        </form>
      )}
      {items.map((v, i) => (
        <div className="notice" key={i}>
          <b>{v.title}</b> ·{' '}
          {t('用戶提供，待核實', 'User supplied, unverified')}
          <p>{[v.date, v.price, v.venue].filter(Boolean).join(' · ')}</p>
          <External url={v.url}>{t('查看連結', 'Visit link')}</External>{' '}
          <button
            className="link"
            onClick={() => {
              if (confirm(t('移除此連結？', 'Remove this local link?')))
                put(items.filter((_, j) => i !== j))
            }}
          >
            {t('移除', 'Remove')}
          </button>
        </div>
      ))}
    </section>
  )
}
export function Content(props: AppProps) {
  const { t, route, data, q, stations, refresh } = props
  const [model, setModel] = useState('')
  const [plan, savePlan] = useLocal<Stop[]>('plan', []),
    [extra, cost] = useLocal('extras', emptyExtras)
  const [saved, store] = useLocal<Saved>('saved', {}),
    [links, put] = useLocal<Suggestion[]>('links', [])
  const [compare, choose] = useState<string[]>([]),
    [comparing, show] = useState(false)
  const [view, change] = useState(0),
    [focused, focus] = useState(''),
    [current, open] = useState<Result>()
  useEffect(() => {
    if (current) props.viewed(current.e.id)
  }, [current])
  const [now, update] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => update(Date.now()), 60000)
    return () => clearInterval(timer)
  }, [])
  const rows = useMemo(
    () => search(data.events, q, stations, t, now, Object.keys(saved)),
    [data, q, now, props.lang, saved],
  )
  const all = useMemo(
    () =>
      data.events.map(
        (e) =>
          rows.find((r) => r.e === e) ||
          ({
            e,
            s: e.sessions[0],
            matches: [],
            checks: [],
            why: [],
            soft: [],
            rank: 0,
          } as Result),
      ),
    [data, rows],
  )
  const statuses = [
    t('已收藏', 'Saved'),
    t('待參加', 'Going'),
    t('已參加', 'Attended'),
    t('已取消', 'Cancelled'),
  ]
  const save = (id: string) => {
    const next = { ...saved }
    if (saved[id]) delete next[id]
    else next[id] = { status: 0, tags: '' }
    store(next)
  }
  const map = () =>
    document.querySelector('.mapbox')?.scrollIntoView({ block: 'center' })
  const card = (r: Result) => {
    const id = r.e.id,
      book = saved[id]
    return (
      <Card
        {...{ r, t, open }}
        active={view === 1 && id === focused}
        mark={
          <button
            aria-label={book ? t('取消收藏', 'Unsave') : t('收藏', 'Save')}
            aria-pressed={!!book}
            className="icon save"
            onClick={() => save(id)}
          >
            <Bookmark fill={book ? 'currentColor' : 'none'} />
          </button>
        }
        actions={
          <>
            <div className="row between actions">
              <button
                className="link"
                disabled={compare.length >= 3 && !compare.includes(id)}
                aria-pressed={compare.includes(id)}
                onClick={() => choose(toggle(compare, id))}
              >
                <Columns2 />
                {compare.includes(id)
                  ? t('已選', 'Selected')
                  : t('比較', 'Compare')}
              </button>
              {view === 1 && route === 0 && r.e.lat && (
                <button
                  className="link"
                  onClick={() => {
                    focus(id)
                    map()
                  }}
                >
                  <MapPin />
                  {t('定位', 'Locate')}
                </button>
              )}
              <button className="link" onClick={() => open(r)}>
                {t('詳情', 'Details')}
                <ArrowRight />
              </button>
            </div>
            {route === 2 && book && (
              <div>
                <label>
                  {t('參與狀態', 'Participation')}
                  <select
                    value={book.status}
                    onChange={(e) =>
                      store({
                        ...saved,
                        [id]: { ...book, status: +e.target.value },
                      })
                    }
                  >
                    {statuses.map((s, i) => (
                      <option key={s} value={i}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t('私人標籤', 'Private tags')}
                  <input
                    value={book.tags}
                    onChange={(e) =>
                      store({
                        ...saved,
                        [id]: { ...book, tags: e.target.value },
                      })
                    }
                  />
                </label>
              </div>
            )}
          </>
        }
      />
    )
  }
  const active = rows.find((r) => r.e.id === focused)
  const exportData = () =>
    download(
      'HK-Explorer.json',
      JSON.stringify({ saved, links, plan, extra }, null, 2),
    )
  const [sync, syncSet] = useLocal('sync', 0)
  useEffect(() => {
    if (!sync) return
    const timer = setInterval(refresh, sync * 3600000)
    return () => clearInterval(timer)
  }, [sync])
  const [asking, confirmClear] = useState(false)
  return (
    <>
      <div className="wrap between refresh-status">
        <small>
          {t('活動資料最近成功更新', 'Last successful event refresh')} ·{' '}
          {stamp(data.last_success)} HKT
        </small>
        <a href="#settings">{t('來源狀態', 'Source health')} ↗</a>
      </div>
      {(data.sources.some((s) => s.method !== 'manual' && s.error) ||
        !data.last_success ||
        now - Date.parse(data.last_success) > 12 * 3600000) && (
        <div role="status" className="warn">
          {t(
            '部分來源更新失敗或超過 12 小時未成功更新，請核對官網。',
            'A feed failed or the last successful refresh was over 12 hours ago. Check sources.',
          )}{' '}
          <a href="#settings">{t('查看狀態', 'Status')}</a>
        </div>
      )}
      {route === 0 &&
        (q.space === 'outdoor' || q.categories.includes('outdoor')) && (
          <Weather lang={props.lang} t={t} date={q.slots[0]?.from} />
        )}
      {route === 0 && (
        <Results
          {...props}
          rows={
            view === 2
              ? [...rows].sort((a, b) =>
                  timing(a.s, t).localeCompare(timing(b.s, t)),
                )
              : rows
          }
          card={card}
          timeline={view === 2}
          view={
            <div className="views">
              {[LayoutGrid, MapIcon, Clock3].map((Icon, i) => (
                <button
                  key={i}
                  title={t(
                    ['列表', '地圖', '時間軸'][i],
                    ['List', 'Map', 'Timeline'][i],
                  )}
                  aria-pressed={view === i}
                  onClick={() => change(i)}
                >
                  <Icon />
                </button>
              ))}
            </div>
          }
          above={
            view === 1 ? (
              <>
                <Suspense fallback="…">
                  <MapPanel
                    events={rows.map((r) => r.e)}
                    t={t}
                    selected={focused}
                    select={focus}
                  />
                </Suspense>
                {active && (
                  <button className="outline wide" onClick={() => open(active)}>
                    {title(active.e, t)} · {timing(active.s, t)}
                    <ArrowRight />
                  </button>
                )}
              </>
            ) : null
          }
        />
      )}
      {route === 1 && (
        <Planner
          {...props}
          {...{ rows, plan, extra, cost, open, all }}
          store={savePlan}
        />
      )}

      {route === 2 && (
        <div className="stack">
          <div className="wrap between">
            <h2>
              {t('我的收藏', 'Saved')} · {Object.keys(saved).length}
            </h2>
            <button className="outline" onClick={exportData}>
              <Download />
              {t('匯出資料', 'Export')}
            </button>
          </div>
          <div className="grid">
            {all
              .filter((r) => saved[r.e.id])
              .map((r) => (
                <div key={r.e.id}>{card(r)}</div>
              ))}
          </div>
          {Object.keys(saved)
            .filter((id) => !all.some((r) => r.e.id === id))
            .map((id) => (
              <div className="notice" key={id}>
                {id} · {t('已過期或來源已移除', 'Expired or removed')}{' '}
                <button onClick={() => save(id)}>{t('移除', 'Remove')}</button>
              </div>
            ))}
          {!Object.keys(saved).length && (
            <a className="soft" href="#discover">
              {t('探索並收藏第一個活動', 'Find a first event')}
              <ArrowRight />
            </a>
          )}
          <ImportLink t={t} items={links} put={put} />
        </div>
      )}
      {route === 3 && (
        <div className="stack">
          <h2>{t('設定', 'Settings')}</h2>
          <section className="surface">
            <h3>{t('裝置偏好', 'Device preferences')}</h3>
            <p>
              {t(
                '在頂部切換語言及主題。所有價格為港元，時間為香港時間。',
                'Change language and theme in the header. Prices in HKD, times in HKT.',
              )}
            </p>
            <p>
              {t(
                '規則模式 · 無需模型、帳戶或金鑰。篩選和對話不會儲存。收藏及行程只存於此瀏覽器。開啟地圖或路線時會連接外部服務。',
                'Rules mode. No model, account or key. Filters and chat are not saved. Bookmarks and plans stay in this browser. Maps and directions use external services.',
              )}
            </p>
            <ModelPicker {...{ model, t }} set={setModel} />
            <label>
              {t('重新讀取快照頻率', 'Reload snapshot')}
              <select value={sync} onChange={(e) => syncSet(+e.target.value)}>
                <option value="0">{t('只在開啟時', 'On load')}</option>
                {[1, 6, 24].map((n) => (
                  <option value={n} key={n}>
                    {n} h
                  </option>
                ))}
              </select>
            </label>
            <div className="wrap actions">
              <button className="outline" onClick={exportData}>
                {t('匯出資料', 'Export data')}
              </button>
              <button className="outline" onClick={() => confirmClear(true)}>
                {t('清除本機資料', 'Clear local data')}
              </button>
            </div>
            {asking && (
              <Modal
                title={t(
                  '清除這個網站的偏好、行程及收藏？',
                  'Clear this site’s preferences, plans and saved items?',
                )}
                close={() => confirmClear(false)}
              >
                <button
                  className="primary"
                  onClick={() => {
                    for (const k of [
                      'saved',
                      'links',
                      'sync',
                      'lang',
                      'dark',
                      'plan',
                      'extras',
                    ])
                      localStorage.removeItem('hk.' + k)
                    location.reload()
                  }}
                >
                  {t('確認清除', 'Confirm removal')}
                </button>
              </Modal>
            )}
          </section>
          <Health t={t} data={data} refresh={refresh} />
        </div>
      )}
      {!!compare.length && (
        <div className="compare row">
          <button onClick={() => show(true)}>
            <Columns2 />
            {t('比較', 'Compare')} {compare.length}/3
          </button>
          <button onClick={() => choose([])}>{t('清空', 'Clear')}</button>
        </div>
      )}
      {comparing && (
        <Modal
          title={t('活動比較', 'Compare events')}
          close={() => show(false)}
        >
          {all
            .filter((r) => compare.includes(r.e.id))
            .map(({ e, s }) => (
              <div key={e.id} className="notice">
                <h3>{title(e, t)}</h3>
                <p>
                  {timing(s, t)} · {venue(e, t)}
                </p>
                <b>{money(e, t)}</b> · {reserve(e, t)} · {availability(e, t)}
              </div>
            ))}
        </Modal>
      )}
      {current && (
        <Details
          {...props}
          explanation={<Explain r={current} model={model} t={t} />}
          r={current}
          close={() => open(undefined)}
          save={() => save(current.e.id)}
          saved={!!saved[current.e.id]}
          actions={(s) => {
            const added = plan.some(
              (v) => v.id === current.e.id && key(s) === key(v),
            )
            return added ? (
              <a
                className="primary"
                href="#planner"
                onClick={() => open(undefined)}
              >
                {t('查看行程', 'View plan')}
                <ArrowRight />
              </a>
            ) : (
              <button
                className="primary"
                disabled={!fit(s, [], now)}
                onClick={() => savePlan([...plan, createStop(current.e, s, q)])}
              >
                <Plus />
                {t('加入行程', 'Add to plan')}
              </button>
            )
          }}
        />
      )}
    </>
  )
}
