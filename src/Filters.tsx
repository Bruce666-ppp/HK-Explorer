import {
  Plus,
  SlidersHorizontal,
  CalendarDays,
  MapPin,
  Ticket,
  Wallet,
  ChevronDown,
  X,
  Tags,
  RotateCcw,
} from 'lucide-react'
import {
  areas,
  day,
  initial,
  keys,
  labels,
  options,
  pick,
  preset,
  regions,
  shift,
  slot,
  toggle,
  type Patch,
  type SearchIntent,
  type Station,
  type Tr,
} from './model.ts'
export interface Props {
  q: SearchIntent
  patch: (p: Patch) => void
  t: Tr
  stations: Station[]
}
export const bounded = (s: string, max: number, min = 0) =>
  Math.min(max, Math.max(min, Math.round(Number(s) || 0)))
export function Filters({ q, patch, t, stations }: Props) {
  const select = (k: keyof typeof options, tc: string, en: string) => (
    <label>
      {t(tc, en)}
      <select value={q[k]} onChange={(e) => patch({ [k]: e.target.value })}>
        {Object.entries(options[k]).map(([v, l]) => (
          <option key={v} value={v}>
            {pick(t, l)}
          </option>
        ))}
      </select>
    </label>
  )
  const num = (
    k: 'buffer' | 'duration' | 'travel' | 'people' | 'walking' | 'advance',
    tc: string,
    en: string,
    max: number,
    min = 0,
  ) => (
    <label>
      {t(tc, en)}
      <input
        type="number"
        min={min}
        max={max}
        value={q[k] || ''}
        placeholder={t('不限', 'Any')}
        onChange={(e) => patch({ [k]: bounded(e.target.value, max, min) })}
      />
    </label>
  )
  const check = (
    k: 'allCosts' | 'free' | 'accessible' | 'noAccount',
    tc: string,
    en: string,
  ) => (
    <label className="tick">
      <input
        type="checkbox"
        checked={q[k]}
        onChange={() => patch({ [k]: !q[k] })}
      />
      {t(tc, en)}
    </label>
  )
  const cats = keys(labels).map((c) => (
    <button
      className="pill"
      key={c}
      aria-pressed={q.categories.includes(c)}
      onClick={() => patch({ categories: toggle(q.categories, c) })}
    >
      {pick(t, labels[c])}
    </button>
  ))
  return (
    <div className="filters">
      <div className="row between">
        <h2>
          <SlidersHorizontal />
          {t('篩選條件', 'Filters')}
        </h2>
        <button className="link" onClick={() => patch(initial)}>
          <RotateCcw />
          {t('重設', 'Reset')}
        </button>
      </div>
      <section>
        <h3>
          <CalendarDays />
          {t('空閒時間', 'Availability')}
        </h3>
        <div className="wrap">
          {['today', 'tomorrow', 'weekend'].map((p, i) => (
            <button
              key={p}
              className="pill"
              aria-pressed={
                q.slots.length === 1 &&
                JSON.stringify(q.slots[0]) === JSON.stringify(preset(p))
              }
              onClick={() => patch({ slots: [preset(p)] })}
            >
              {t(
                ['今天', '明天', '週末'][i],
                ['Today', 'Tomorrow', 'Weekend'][i],
              )}
            </button>
          ))}
        </div>
        {q.slots.map((s, i) => {
          const change = (p: Partial<typeof s>) =>
            patch({
              slots: q.slots.map((v, j) => (i === j ? { ...v, ...p } : v)),
            })
          return (
            <div className="slot" key={i}>
              <div className="row between">
                <b>
                  {t('時段', 'Slot')} {i + 1}
                </b>
                <button
                  aria-label={t('移除時段', 'Remove slot')}
                  onClick={() =>
                    patch({ slots: q.slots.filter((_, j) => i !== j) })
                  }
                >
                  <X />
                </button>
              </div>
              {(['from', 'to'] as const).map((k) => (
                <label key={k}>
                  {k === 'from'
                    ? t('開始日期', 'Start date')
                    : t('結束日期', 'End date')}
                  <input
                    type="date"
                    value={s[k]}
                    min={k === 'to' ? s.from : day()}
                    onChange={(e) => {
                      let v = e.target.value
                      if (v)
                        change(
                          k === 'from'
                            ? {
                                from: v,
                                to: s.to < v || s.to === s.from ? v : s.to,
                              }
                            : { to: v < s.from ? s.from : v },
                        )
                    }}
                  />
                </label>
              ))}
              <div className="two">
                {(['start', 'end'] as const).map((k) => (
                  <label key={k}>
                    {k === 'start' ? t('開始', 'From') : t('結束', 'Until')}
                    <input
                      type="time"
                      value={s[k]}
                      onChange={(e) => change({ [k]: e.target.value })}
                    />
                  </label>
                ))}
              </div>
              {s.end && s.end <= s.start && (
                <small>{t('翌日結束', 'Ends the next day')}</small>
              )}
              <small>{t('每週重複 · 可多選', 'Repeat weekly')}</small>
              <div className="row week">
                {[1, 2, 3, 4, 5, 6, 0].map((w) => (
                  <button
                    key={w}
                    aria-label={t(
                      '星期' + '日一二三四五六'[w],
                      ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][w],
                    )}
                    aria-pressed={s.weekly.includes(w)}
                    onClick={() =>
                      change({
                        weekly: toggle(s.weekly, w),
                        to: s.from === s.to ? shift(s.from, 28) : s.to,
                      })
                    }
                  >
                    {t('日一二三四五六'[w], 'SMTWTFS'[w])}
                  </button>
                ))}
              </div>
            </div>
          )
        })}
        <button
          className="outline wide"
          onClick={() => patch({ slots: [...q.slots, slot()] })}
        >
          <Plus />
          {t('自訂日期及時段', 'Add date & time')}
        </button>
      </section>
      <section>
        <h3>
          <Tags />
          {t('活動類型', 'Interests')}
        </h3>
        <div className="wrap">{cats.slice(0, 7)}</div>
        <details
          open={
            q.categories.some((c) => keys(labels).indexOf(c) > 6) || undefined
          }
        >
          <summary>
            {t('更多類型', 'More interests')}
            <ChevronDown />
          </summary>
          <div className="wrap">{cats.slice(7)}</div>
        </details>
        <label>
          {t('關鍵字或自訂標籤', 'Keyword or custom tag')}
          <input
            value={q.q}
            onChange={(e) => patch({ q: e.target.value })}
            placeholder={t('例：爵士', 'e.g. Jazz')}
          />
        </label>
      </section>
      <section>
        <div className="row between">
          <h3>
            <Wallet />
            {t('總預算', 'Budget')}
          </h3>
          <label className="money">
            HK${' '}
            <input
              aria-label={t('預算', 'Budget')}
              type="number"
              min="0"
              max="1000"
              value={q.budget}
              onChange={(e) => patch({ budget: bounded(e.target.value, 1000) })}
            />
          </label>
        </div>
        <input
          aria-label={t('預算滑桿', 'Budget slider')}
          type="range"
          min="0"
          max="1000"
          step="1"
          value={q.budget}
          onChange={(e) => patch({ budget: +e.target.value })}
        />
        <div className="row between">
          <small>$0</small>
          <small>$1000</small>
        </div>
        {check('free', '只看免費活動', 'Free only')}
        {check(
          'allCosts',
          '包含來回交通及其他支出',
          'Include return travel & extras',
        )}
        <small>
          {q.allCosts
            ? t('未核實交通費會分列', 'Unknown fares listed separately')
            : t('只計算活動票價', 'Tickets only')}
        </small>
      </section>
      <section>
        <h3>
          <MapPin />
          {t('地點與交通', 'Location & travel')}
        </h3>
        <label>
          {t('地區', 'Region')}
          <select
            value={q.region}
            onChange={(e) =>
              patch({ region: e.target.value, district: '', excluded: [] })
            }
          >
            <option value="">{t('全香港', 'All Hong Kong')}</option>
            {keys(regions).map((r) => (
              <option key={r} value={r}>
                {pick(t, regions[r])}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('行政區', 'District')}
          <select
            value={q.district}
            onChange={(e) => patch({ district: e.target.value })}
          >
            <option value="">{t('所有地區', 'All districts')}</option>
            {(areas[q.region] || Object.values(areas).flat()).map((a) => (
              <option key={a} value={a.split('|')[0]}>
                {pick(t, a.split('|'))}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('出發港鐵站', 'From MTR station')}
          <select
            value={q.station}
            onChange={(e) => patch({ station: e.target.value, place: '' })}
          >
            <option value="">{t('未選擇', 'Choose a station')}</option>
            {stations.map((s) => (
              <option key={s.id} value={s.id}>
                {t(s.name, s.en)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('或輸入起點', 'Or type an origin')}
          <input
            value={q.place}
            onChange={(e) => patch({ place: e.target.value, station: '' })}
            placeholder={t('只在本頁使用', 'This session only')}
          />
        </label>
        {select('transport', '偏好交通', 'Preferred mode')}
      </section>
      <section>
        <h3>
          <Ticket />
          {t('預約', 'Reservations')}
        </h3>
        {select('booking', '預約要求', 'Booking preference')}
        {check('noAccount', '避免必須註冊帳戶', 'Avoid required accounts')}
        <details>
          <summary>
            {t('報名時間', 'Booking window')}
            <ChevronDown />
          </summary>
          <label>
            {t('最晚報名日期', 'Latest booking deadline')}
            <input
              type="date"
              min={day()}
              value={q.deadline}
              onChange={(e) => patch({ deadline: e.target.value })}
            />
          </label>
          {num('advance', '最少提前天數', 'Min. lead days', 365)}
        </details>
      </section>
      <section>
        <details>
          <summary>
            {t('個人及交通偏好', 'Preferences & limits')}
            <ChevronDown />
          </summary>
          {num('people', '同行人數（包括自己）', 'Group size', 100, 1)}
          {num('duration', '最長活動時間（分鐘）', 'Max duration (min)', 1440)}
          {num('buffer', '場次間緩衝（分鐘）', 'Buffer (min)', 240)}
          {num('travel', '最長交通時間（分鐘）', 'Max travel (min)', 720)}
          {num('walking', '最長步程（米）', 'Max walk (m)', 50000)}
          {select('mood', '氣氛', 'Crowd preference')}
          {select('space', '環境', 'Setting')}
          {select('language', '活動語言', 'Event language')}
          {select('social', '社交強度', 'Social level')}
          {check('accessible', '需要無障礙設施', 'Accessible facilities')}
        </details>
      </section>
      <section>
        <details>
          <summary>
            {t('調整推薦權重', 'Ranking weights')}
            <ChevronDown />
          </summary>
          {keys(q.weights).map((k, i) => (
            <label key={k}>
              {t(['時間', '費用', '證據', '距離', '興趣'][i], k)} ·{' '}
              {q.weights[k]}
              <input
                type="range"
                min="0"
                max="5"
                value={q.weights[k]}
                onChange={(e) =>
                  patch({ weights: { ...q.weights, [k]: +e.target.value } })
                }
              />
            </label>
          ))}
          <button
            className="link"
            onClick={() => patch({ weights: initial.weights })}
          >
            {t('恢復權重', 'Restore weights')}
          </button>
        </details>
      </section>
    </div>
  )
}
export function Chips({ q, patch, t, stations }: Props) {
  const out: [string, Patch][] = []
  q.slots.forEach((s, i) =>
    out.push([
      [
        s.from,
        s.from === s.to ? '' : '– ' + s.to,
        s.start || s.end ? (s.start || '00:00') + '–' + (s.end || '24:00') : '',
        s.weekly
          .map((w) =>
            t(
              '日一二三四五六'[w],
              ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][w],
            ),
          )
          .join('/'),
      ].join(' '),
      { slots: q.slots.filter((_, j) => i !== j) },
    ]),
  )
  q.categories.forEach((c) =>
    out.push([pick(t, labels[c]), { categories: toggle(q.categories, c) }]),
  )
  for (const k of keys(options))
    if (q[k] !== initial[k] && k !== 'sort')
      out.push([
        pick(t, (options[k] as Record<string, string[]>)[q[k]]),
        { [k]: initial[k] },
      ])
  q.excluded.forEach((c) =>
    out.push([
      '− ' + pick(t, regions[c as keyof typeof regions]),
      { excluded: toggle(q.excluded, c) },
    ]),
  )
  if (q.region)
    out.push([
      pick(t, regions[q.region as keyof typeof regions]),
      { region: '' },
    ])
  if (q.station) {
    let s = stations.find((v) => v.id === q.station)
    out.push([s ? t(s.name, s.en) : q.station, { station: '' }])
  }
  const values = {
    q: q.q,
    district: pick(
      t,
      Object.values(areas)
        .flat()
        .find((a) => a.startsWith(q.district + '|'))
        ?.split('|') || [''],
    ),
    place: q.place,
    budget: '≤ HK$' + q.budget,
    allCosts: t('含交通', 'Incl. fares'),
    free: t('免費', 'Free'),
    accessible: t('無障礙', 'Accessible'),
    people: q.people + t(' 人', ' people'),
    deadline: '≤ ' + q.deadline,
    advance: q.advance + t(' 天', ' days'),
    noAccount: t('免註冊', 'No account'),
    buffer: t('緩衝 ', 'Buffer ') + q.buffer + ' min',
    travel: t('交通 ', 'Travel ') + q.travel + ' min',
    walking: q.walking + ' m',
    duration: '≤ ' + q.duration + ' min',
  }
  for (const k of keys(values))
    if (q[k] !== initial[k]) out.push([values[k], { [k]: initial[k] }])
  return (
    <div className="wrap chips">
      {out.length ? (
        out.map(([str, p], i) => (
          <button className="pill" key={i} onClick={() => patch(p)}>
            {str}
            <X />
          </button>
        ))
      ) : (
        <small>
          {t('全香港 · 所有即將舉行的活動', 'Hong Kong · All upcoming events')}
        </small>
      )}
    </div>
  )
}
