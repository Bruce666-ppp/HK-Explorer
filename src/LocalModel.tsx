import { useState } from 'react'
import type { Result } from './search.ts'
import type { Tr } from './model.ts'
const host = 'http://127.0.0.1:11434/api/'
export const onLoopback = () =>
  ['127.0.0.1', 'localhost'].includes(location.hostname)
const settings: RequestInit = {
  credentials: 'omit',
  redirect: 'error',
  referrerPolicy: 'no-referrer',
}
type Installed = {
  name: string
  remote_host?: string
  remote_model?: string
  size: number
}
export async function localModels() {
  if (!onLoopback()) throw Error()
  const r = await fetch(host + 'tags', {
    ...settings,
    signal: AbortSignal.timeout(3000),
  })
  if (!r.ok) throw Error()
  const data: { models: Installed[] } = await r.json()
  return data.models
    .filter(
      (m) =>
        !m.remote_host &&
        !m.remote_model &&
        m.size > 0 &&
        !/cloud|remote/i.test(m.name) &&
        /^[a-zA-Z0-9_.:/-]+$/.test(m.name),
    )
    .map((m) => m.name)
}
export function ModelPicker({
  t,
  model,
  set,
}: {
  t: Tr
  model: string
  set: (name: string) => void
}) {
  const [list, put] = useState<string[]>([]),
    [note, say] = useState('')
  if (!onLoopback())
    return (
      <small>
        {t(
          '本機 AI 只在本機版提供。',
          'Local AI is available on loopback only.',
        )}
      </small>
    )
  return (
    <section className="notice">
      <b>{t('本機 AI 解說（可選）', 'Local AI explanations (optional)')}</b>
      <p>
        {t(
          '只連接本機 Ollama。請先設定 OLLAMA_NO_CLOUD=1。只會在你點選解說時傳送規則標籤，不傳活動文字、對話或起點。',
          'Use a local Ollama installation with OLLAMA_NO_CLOUD=1. Explanations send rule labels only when requested. No source text, chat or origin.',
        )}
      </p>
      <button
        className="outline"
        onClick={async () => {
          say('…')
          try {
            const names = await localModels()
            if (!names.length) throw Error()
            put(names)
            say('')
          } catch {
            set('')
            put([])
            say(
              t(
                '本機模型未能使用，保留規則模式。',
                'Local model unavailable. Rules mode remains active.',
              ),
            )
          }
        }}
      >
        {t('讀取本機模型', 'Check local models')}
      </button>
      <label>
        {t('解說模式', 'Explanation mode')}
        <select value={model} onChange={(e) => set(e.target.value)}>
          <option value="">{t('規則模式', 'Rules mode')}</option>
          {[...new Set([...list, model])].filter(Boolean).map((v) => (
            <option key={v} value={v}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <p role="status">{note}</p>
    </section>
  )
}
export function Explain({ model, r, t }: { model: string; r: Result; t: Tr }) {
  const [note, say] = useState('')
  if (!model || !onLoopback()) return null
  async function run() {
    say('…')
    try {
      if (!(await localModels()).includes(model)) throw Error()
      const prompt =
        t(
          '只按以下理由，用一句中文概括匹配與待核實條件，不加入其他事實。',
          'Summarize these match reasons and unknowns in one sentence. Do not add facts.',
        ) +
        JSON.stringify({
          matches: r.why,
          unverified: r.checks,
          preferences: r.soft,
        })
      const response = await fetch(host + 'generate', {
        ...settings,
        method: 'POST',
        signal: AbortSignal.timeout(30000),
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          prompt,
          stream: false,
          options: { temperature: 0, num_predict: 120 },
        }),
      })
      if (!response.ok) throw Error()
      const { response: reply } = await response.json()
      if (typeof reply !== 'string' || !reply.trim()) throw Error()
      say(reply.slice(0, 450))
    } catch {
      say(
        t(
          '本機解說未能使用，規則結果不變。',
          'Local explanation unavailable. Rules still apply.',
        ),
      )
    }
  }
  return (
    <div>
      <button className="link" disabled={note === '…'} onClick={run}>
        {t('本機 AI 解說 · 僅供參考', 'Local AI · explain match')}
      </button>
      <p role="status">{note}</p>
    </div>
  )
}
