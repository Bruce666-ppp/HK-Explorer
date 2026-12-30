import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import {
  areas,
  districtKeys,
  districts,
  keys,
  regions,
  options,
  toggle,
  pick,
} from './model.ts'
import { selection, changeGroup } from './geography.ts'
import type { Props } from './Filters.tsx'

const minutes = [0, 15, 30, 45, 60, 90]
export function Location({ q, patch, t, stations }: Props) {
  const selected = q.selectedDistricts
  const count = keys(regions).filter((k) =>
    selection(selected, districtKeys(k)),
  ).length
  const update = (group: string[]) =>
    patch({ selectedDistricts: changeGroup(selected, group) })
  const [query, filter] = useState('')
  const match = stations.filter((s) =>
    [s.id, s.name, s.en, t(s.name)].some((v) =>
      v.toLowerCase().includes(query.trim().toLowerCase()),
    ),
  )
  const [custom, setCustom] = useState(false)
  const editing = custom || !minutes.includes(q.travel)
  return (
    <div className="location">
      <div className="row between">
        <b>{t('地區', 'Regions')}</b>
        <button
          className="link clear-area"
          onClick={() => patch({ selectedDistricts: [] })}
        >
          {t('清除全部', 'Clear all')}
        </button>
      </div>
      <div className="wrap regions">
        {(['all', ...keys(regions)] as const).map((k) => {
          const all = k === 'all',
            group = all ? districts : districtKeys(k)
          const state = selection(selected, group)
          return (
            <button
              key={k}
              data-region={k}
              className="pill"
              aria-pressed={state}
              onClick={() =>
                all ? patch({ selectedDistricts: districts }) : update(group)
              }
            >
              {state === 'mixed' && <span aria-hidden>− </span>}
              {all ? t('全香港', 'All Hong Kong') : pick(t, regions[k])}
            </button>
          )
        })}
      </div>
      <details className="districts">
        <summary>
          {t('選擇行政區', 'Choose districts')} <ChevronDown />
        </summary>
        {keys(regions).map((k) => {
          const group = districtKeys(k),
            n = group.filter((v) => selected.includes(v)).length
          return (
            <div
              key={k}
              className="area"
              role="group"
              aria-label={pick(t, regions[k])}
            >
              <div className="row between">
                <b>
                  {pick(t, regions[k])} · {n}/{group.length}
                </b>
                <button className="link" onClick={() => update(group)}>
                  {n === group.length
                    ? t('取消全選', 'Deselect all')
                    : t('全選', 'Select all')}
                </button>
              </div>
              <div className="wrap">
                {areas[k].map((pair) => {
                  const id = pair.split('|')[0]
                  return (
                    <button
                      className="pill"
                      key={id}
                      data-district={id}
                      aria-pressed={selected.includes(id)}
                      onClick={() => update([id])}
                    >
                      {pick(t, pair.split('|'))}
                    </button>
                  )
                })}
              </div>
            </div>
          )
        })}
      </details>
      <small role="status">
        {selected.length
          ? t(
              '已選 ' + count + ' 個地區、' + selected.length + ' 個行政區',
              count + ' regions · ' + selected.length + ' districts',
            )
          : t('請至少選擇一個行政區', 'Choose at least one district')}
      </small>
      <label>
        {t('搜尋車站', 'Search stations')}
        <input
          type="search"
          value={query}
          onChange={(e) => filter(e.target.value)}
          placeholder={t('站名、英文或代碼', 'Name or code')}
        />
      </label>
      {!match.length && <small>{t('找不到車站', 'No station found')}</small>}
      <label>
        {t('出發港鐵站', 'From MTR station')}
        <select
          value={q.station}
          onChange={(e) => {
            patch({ station: e.target.value, place: '' })
            filter('')
          }}
        >
          <option value="">{t('未選擇', 'Choose a station')}</option>
          {stations
            .filter((s) => s.id === q.station || match.includes(s))
            .map((s) => (
              <option key={s.id} value={s.id}>
                {t(s.name, s.en)}
              </option>
            ))}
        </select>
      </label>
      <label>
        {t('或輸入起點', 'Or type an origin')}
        <input
          autoComplete="off"
          value={q.place}
          onChange={(e) => patch({ place: e.target.value, station: '' })}
          placeholder={t('只在本頁使用', 'This session only')}
        />
      </label>
      {q.place && (
        <small>
          {t(
            '手動起點留在本頁。請在外部地圖自行輸入。',
            'Typed origins stay here. Enter yours again on external maps.',
          )}
        </small>
      )}
      <h4>{t('偏好交通', 'Travel modes')}</h4>
      <div className="wrap modes">
        {keys(options.transport).map((k) => (
          <button
            key={k}
            data-mode={k}
            className="pill"
            aria-pressed={
              k === 'any' ? !q.transport.length : q.transport.includes(k)
            }
            onClick={() =>
              patch({ transport: k === 'any' ? [] : toggle(q.transport, k) })
            }
          >
            {pick(t, options.transport[k])}
          </button>
        ))}
      </div>
      <h4>{t('單程交通時間', 'One-way travel time')}</h4>
      <div className="wrap minutes">
        {minutes.map((n) => (
          <button
            className="pill"
            key={n}
            data-min={n}
            aria-pressed={!editing && q.travel === n}
            onClick={() => {
              setCustom(false)
              patch({ travel: n })
            }}
          >
            {n ? n + t(' 分鐘內', ' min max') : t('不限', 'Any')}
          </button>
        ))}
        <button
          className="pill"
          aria-pressed={editing}
          onClick={() => setCustom(true)}
        >
          {t('自訂', 'Custom')}
        </button>
      </div>
      {editing && (
        <label>
          {t('單程上限（分鐘）', 'One-way limit (min)')}
          <input
            type="number"
            min="1"
            max="720"
            value={q.travel || ''}
            onChange={(e) =>
              patch({
                travel: Math.max(0, Math.min(720, Math.round(+e.target.value))),
              })
            }
          />
        </label>
      )}
      <small>
        {t(
          '尚未連接路線服務。交通方式和時間只作偏好，車程未知的活動會保留。',
          'No routing service connected. Modes and times are preferences. Unknown journeys are retained.',
        )}
      </small>
    </div>
  )
}
