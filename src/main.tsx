import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Compass,
  Bookmark,
  Route,
  Settings,
  Languages,
  Sun,
  Moon,
  SlidersHorizontal,
  ArrowRight,
} from 'lucide-react'
import {
  asset,
  initial,
  type Dataset,
  type Lang,
  type Patch,
  type SearchIntent,
  type Tr,
} from './model.ts'
import { translator } from './i18n.ts'
import { Chips, Filters, type Props } from './Filters.tsx'
import './style.css'
import './results.css'
import { Hero } from './Chat.tsx'
import { Modal, useLocal } from './ui.tsx'
import { Content } from './Content.tsx'
const nav = ['discover', 'planner', 'saved', 'settings']
function useRoute() {
  const get = () => Math.max(0, nav.indexOf(location.hash.slice(1)))
  const [route, set] = useState(get)
  useEffect(() => {
    const change = () => {
      set(get())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  return route
}
const empty: Dataset = {
  version: 1,
  events: [],
  stations: [],
  sources: [],
  credit: '',
}
export interface AppProps extends Props {
  data: Dataset
  route: number
  refresh: () => void
  lang: Lang
  viewed: (id: string) => void
}
function App() {
  const [lang, langSet] = useLocal<Lang>('lang', 'zh-Hant'),
    [dark, toggle] = useLocal('dark', false),
    t: Tr = translator(lang)
  const [last, viewed] = useState('')
  const [q, set] = useState<SearchIntent>(initial),
    [drawer, show] = useState(false)
  const [data, put] = useState(empty),
    [status, state] = useState('loading'),
    [version, bump] = useState(0)
  const refresh = () => bump((n) => n + 1)
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  }, [lang, dark])
  useEffect(() => {
    let live = true
    state('loading')
    fetch(asset + 'data.json', { cache: 'no-cache' })
      .then(async (r) => {
        if (!r.ok) throw Error()
        const v: Dataset = await r.json()
        if (
          v.version !== 1 ||
          !Array.isArray(v.events) ||
          !Array.isArray(v.stations) ||
          !Array.isArray(v.sources) ||
          v.events.some(
            (e) =>
              !e.id ||
              !e.title ||
              !e.sessions?.length ||
              !e.categories?.length ||
              !e.fetched_at,
          )
        )
          throw Error()
        if (live) {
          put(v)
          state(
            r.headers.get('X-HK-Cache')
              ? 'cached'
              : !v.events.length
                ? 'empty'
                : 'ok',
          )
        }
      })
      .catch(() => {
        if (live) state('error')
      })
    return () => {
      live = false
    }
  }, [version])
  const route = useRoute(),
    patch = (p: Patch) => set((old) => ({ ...old, ...p })),
    props = { t, q, patch, stations: data.stations }
  const names = [
    t('探索活動', 'Discover'),
    t('我的行程', 'Planner'),
    t('我的收藏', 'Saved'),
    t('設定', 'Settings'),
  ]
  return (
    <>
      <header>
        <div className="frame row">
          <a className="brand" href="#discover">
            <img alt="" width="38" height="38" src={asset + 'mark.svg'} />
            HK Explorer
          </a>
          <nav>
            {route === 0 && (
              <button className="primary fab" onClick={() => show(true)}>
                <SlidersHorizontal />
                {t('篩選', 'Filters')}
              </button>
            )}
            {[Compass, Route, Bookmark, Settings].map((Icon, i) => (
              <a
                key={i}
                href={'#' + nav[i]}
                aria-current={route === i ? 'page' : undefined}
              >
                <Icon />
                {names[i]}
              </a>
            ))}
          </nav>
          <div className="tools row">
            <label className="lang">
              <Languages />
              <select
                aria-label="Language"
                value={lang}
                onChange={(e) => langSet(e.target.value as Lang)}
              >
                <option value="zh-Hant">繁中</option>
                <option value="zh-Hans">简中</option>
                <option value="en">EN</option>
              </select>
            </label>
            <button
              className="icon"
              onClick={() => toggle(!dark)}
              aria-label={t('切換主題', 'Switch theme')}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
          </div>
        </div>
      </header>
      <main className="frame">
        {route === 0 && (
          <Hero
            {...props}
            data={data}
            last={data.events.find((e) => e.id === last)}
          />
        )}
        {status !== 'ok' && (
          <div role="status" className="notice">
            {status === 'error'
              ? t('資料載入失敗', 'Data unavailable')
              : status === 'cached'
                ? t(
                    '連線失敗，正使用上次快照。',
                    'Offline. Showing a cached snapshot.',
                  )
                : status === 'empty'
                  ? t('快照中沒有活動', 'Empty snapshot')
                  : t('正在載入…', 'Loading…')}{' '}
            {status !== 'loading' && (
              <button onClick={refresh}>{t('重試', 'Retry')}</button>
            )}
          </div>
        )}
        <div className={route === 0 ? 'layout' : ''}>
          {route === 0 && (
            <>
              <aside className="surface">
                <Filters {...props} />
              </aside>

              {drawer && (
                <Modal title={names[0]} drawer close={() => show(false)}>
                  <Filters {...props} />
                  <button
                    className="primary wide dock"
                    onClick={() => show(false)}
                  >
                    {t('查看活動', 'Show results')}
                    <ArrowRight />
                  </button>
                </Modal>
              )}
            </>
          )}
          <div className="results">
            {route === 0 && <Chips {...props} />}
            <Content
              viewed={viewed}
              {...props}
              data={data}
              route={route}
              refresh={refresh}
              lang={lang}
            />
          </div>
        </div>
      </main>
      <footer className="frame">
        <b>HK Explorer</b> · Asia/Hong_Kong · HKD{' '}
        <a href="#settings">{t('資料來源與私隱', 'Sources & privacy')}</a> ·{' '}
        {t(
          '插畫為分類示意，非官方海報',
          'Thematic illustrations, not official posters',
        )}
        <p>{data.credit}</p>
      </footer>
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  navigator.serviceWorker.register(asset + 'sw.js').catch(() => {})
