import { useState } from 'react'
import { MessageCircle, Search, ArrowRight, Send } from 'lucide-react'
import { type Dataset, type EventData, type Patch } from './model.ts'
import { Chips, type Props } from './Filters.tsx'
import { Modal } from './ui.tsx'
import { interpret } from './intent.ts'
import { search } from './search.ts'
import { money, reserve, title, timing } from './Results.tsx'
import { bookingReply, safeUrl } from './links.ts'

type Turn = { ask: string; reply: string; href?: string; delta?: Patch }
export function Hero(props: Props & { data: Dataset; last?: EventData }) {
  const { q, t, patch, stations, data, last } = props
  const [turns, setTurns] = useState<Turn[]>([]),
    [text, set] = useState(''),
    [chat, show] = useState(false)
  const record = (turn: Turn) => {
    setTurns((old) => [...old.slice(-9), turn])
    set('')
  }
  function ask(value: string) {
    const a = value.trim()
    if (!a) {
      patch({ q: '' })
      setTurns([])
      return
    }
    if (
      /截止|有.*[餘余]票|[預预][約约].*[嗎吗]|[報报]名.*[嗎吗]|官[网網]|availability|deadline|can i book/i.test(
        a,
      )
    ) {
      const e = last
      record({
        ask: a,
        reply: e
          ? [
              title(e, t),
              reserve(e, t),
              bookingReply(e, t, /明天|tomorrow/i.test(a)),
            ].join(' · ')
          : t(
              '請先點選想查詢的活動，再回來追問。',
              'Open the event you mean, then ask again.',
            ),
        href: safeUrl(e?.booking_url || e?.official_url || e?.source_url),
      })
      return
    }
    const change = interpret(a, q, stations),
      next = { ...q, ...change }
    patch(change)
    const results = search(data.events, next, stations, t)
    const ready = results.filter((r) => !r.checks.length).length
    const needs =
      (next.sort === 'distance' || next.travel || next.walking) &&
      !next.station &&
      !next.place
    const answer = needs
      ? t('請在篩選中選擇出發站。', 'Choose a departure station.')
      : ready
        ? t('找到 ' + ready + ' 項符合條件的活動。', ready + ' matches.')
        : results.length
          ? t(
              '沒有完全符合的活動，另有 ' + results.length + ' 項待核實。',
              'No exact matches. ' + results.length + ' need verification.',
            )
          : t(
              '找不到相符場次，可移除部分條件。',
              'No matches. Try clearing a filter.',
            )
    record({ ask: a, reply: answer, delta: change })
  }
  const lastTurn = turns.at(-1)
  const rows = chat ? search(data.events, q, stations, t).slice(0, 3) : []
  const form = (modal: boolean) => (
    <form
      className="search"
      onSubmit={(e) => {
        e.preventDefault()
        ask(text)
      }}
    >
      {modal ? <MessageCircle /> : <Search />}
      <input
        autoFocus={modal}
        maxLength={320}
        aria-label={t('搜尋活動', 'Search events')}
        placeholder={t('明天下午看展，預算 150 港幣…', 'Art tomorrow, HK$150…')}
        value={text}
        onChange={(e) => set(e.target.value)}
      />
      <button className="primary">
        {modal ? (
          <>
            {t('發送', 'Ask')}
            <Send />
          </>
        ) : (
          <>
            {t('探索', 'Explore')}
            <ArrowRight />
          </>
        )}
      </button>
    </form>
  )
  return (
    <>
      <div className="hero">
        <div className="eyebrow">
          <span />
          YOUR CITY. YOUR CURIOSITY.
        </div>
        <h1>{t('香港，今天想去哪裡？', 'Explore Hong Kong')}</h1>
        {form(false)}
        <div className="quick">
          <button
            className="talk"
            aria-label={t('對話 · 規則模式', 'Chat · Rules')}
            onClick={() => show(true)}
          >
            <MessageCircle />
            {t('對話 · 規則模式', 'Chat · Rules')}
          </button>
          {[
            t('週末免費', 'Weekend free'),
            t('港島展覽', 'Island art'),
            t('音樂演出', 'Music'),
          ].map((v, i) => (
            <button
              key={i}
              onClick={() =>
                ask(i === 1 && v === 'Island art' ? 'Hong Kong Island art' : v)
              }
            >
              {v}
            </button>
          ))}
        </div>
        {lastTurn && (
          <div role="status" className="answer">
            {lastTurn.ask} · {lastTurn.reply}{' '}
            {lastTurn.href && (
              <a href={lastTurn.href} target="_blank" rel="noreferrer">
                {t('官方來源', 'Source')} ↗
              </a>
            )}{' '}
            <button onClick={() => show(true)}>
              {t('繼續對話', 'Continue')} ›
            </button>
          </div>
        )}
      </div>
      {chat && (
        <Modal
          title={t('活動助手 · 規則模式', 'Event assistant · Rules mode')}
          close={() => show(false)}
        >
          <div className="stack chat">
            <Chips {...props} />
            <small>
              {t(
                '可輸入「每週三 14–17 點」或「不要九龍」。再便宜一點會下調預算 20%。',
                'Try “tomorrow 14–17” or “avoid Kowloon”. Cheaper reduces the budget by 20%.',
              )}
            </small>
            {last && (
              <button
                className="link"
                onClick={() =>
                  ask(t('明天還能報名嗎？', 'Can I book tomorrow?'))
                }
              >
                {t('查詢上次查看的活動', 'Ask about last viewed event')} ·{' '}
                {title(last, t)}
              </button>
            )}
            {form(true)}
            <div aria-live="polite">
              {turns
                .slice()
                .reverse()
                .map((it, i) => (
                  <div key={i} className="notice">
                    <strong>{it.ask}</strong>
                    <p>{it.reply}</p>
                    {it.href && (
                      <a
                        className="link"
                        href={it.href}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {t('官方來源', 'Official source')} ↗
                      </a>
                    )}
                    {it.delta && (
                      <details>
                        <summary>
                          {t('本輪條件變更', 'Applied changes')}
                        </summary>
                        <code>{JSON.stringify(it.delta)}</code>
                      </details>
                    )}
                  </div>
                ))}
            </div>
            <h3>{t('目前搜尋結果', 'Current results')}</h3>
            {rows.map(({ e, s, checks }) => (
              <p key={e.id}>
                {title(e, t)}
                <br />
                <small>
                  {timing(s, t)} · {money(e, t)}{' '}
                  {checks.length ? t(' · 待核實', ' · Needs checks') : ''}
                </small>
              </p>
            ))}
            <button className="primary" onClick={() => show(false)}>
              {t('返回活動列表', 'See results')}
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}
