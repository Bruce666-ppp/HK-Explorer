import { Database, RefreshCw } from 'lucide-react'
import { updateLabel, stamp, type Dataset, type Tr } from './model.ts'
export function Health({
  t,
  data,
  refresh,
}: {
  t: Tr
  data: Dataset
  refresh: () => void
}) {
  return (
    <section className="surface">
      <div className="row between">
        <h2>
          <Database />
          {t('資料來源', 'Source health')}
        </h2>
        <button className="outline" onClick={refresh}>
          <RefreshCw />
          {t('重新載入', 'Reload')}
        </button>
      </div>
      <p>
        {t('共', 'Total')} {data.events.length}{' '}
        {t(
          '個節目，已按來源與場次去重。時間均為香港時間。',
          'programmes after deduplication. All times are HKT.',
        )}
      </p>
      {data.sources.map((s) => (
        <section className="notice" key={s.name}>
          <a href={s.url} target="_blank" rel="noreferrer">
            {s.name} ↗
          </a>{' '}
          · {s.count} {t('筆', 'records')} ·{' '}
          {s.error
            ? (s.count
                ? t('更新失敗，沿用上次資料', 'Refresh failed, cached records')
                : t('來源不可用', 'Unavailable')) +
              ' ' +
              s.error +
              ' · '
            : ''}
          {updateLabel(t, s.at)}
          <br />
          {s.method === 'manual'
            ? t('人工核對', 'Manual review')
            : t('上次成功', 'Last success')}{' '}
          {stamp(s.at)} HKT
          <br />
          {t('最近處理', 'Last processed')} {stamp(s.attempt)} ·{' '}
          {t('合併', 'Merged')} {s.duplicates ?? 0}
        </section>
      ))}
      <p>
        {t(
          '自動來源每 6 小時排程，可能延遲或暫停。人工記錄只在核對時更新。此頁重讀已發佈資料，沒有即時餘票。',
          'Automatic refreshes are scheduled every six hours and can be delayed or paused. Manual reviews retain their dates. Reload reads published data, not live inventory.',
        )}
      </p>
      <p>
        {t(
          '距離參考點採用運輸署同名車站附近的公共交通站點，並非月台或實際步程。',
          'Distance uses a nearby same-name public transport stop as a reference, not a platform or walking route.',
        )}
      </p>
      <a
        className="link"
        target="_blank"
        rel="noreferrer"
        href="./source-health.json"
      >
        {t('來源報告', 'Source report')} JSON ↗
      </a>{' '}
      ·{' '}
      <a
        className="link"
        target="_blank"
        rel="noreferrer"
        href="https://data.gov.hk/en/terms-and-conditions"
      >
        DATA.GOV.HK ↗
      </a>
    </section>
  )
}
