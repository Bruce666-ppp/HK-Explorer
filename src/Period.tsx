import { day, stamp, type EventData, type Session, type Tr } from './model.ts'
import { exhibit, phase, remaining, visits } from './lifecycle.ts'
import { safeUrl } from './links.ts'
export function Period({
  e,
  s,
  t,
  detail = false,
}: {
  e: EventData
  s: Session
  t: Tr
  detail?: boolean
}) {
  if (!exhibit(e)) return null
  const today = day(),
    n = remaining(e, today),
    permanent = e.event_type === 'permanent'
  const times = visits(e, s.date)
  const range = permanent
    ? t('常設展覽', 'Permanent exhibition')
    : [
        e.exhibition_start_date || t('開展日期待核實', 'Start unconfirmed'),
        e.exhibition_end_date || t('結束日期未公布', 'End date unannounced'),
      ].join(' – ')
  const state = phase(e, t, today)
  return (
    <div className="period">
      <strong>{range}</strong>
      <div>
        {state !== range ? state : ''}
        {n !== undefined && n >= 0 && (
          <>
            {' '}
            ·{' '}
            {n === 0
              ? t('今日閉展', 'Ends today')
              : t('距閉展 ' + n + ' 天', n + ' days to close')}
          </>
        )}
      </div>
      {!s.start && (
        <div>{t('開放時間待核實', 'Opening hours unconfirmed')}</div>
      )}
      {times.length > 1 && (
        <div>
          {t('當日時段', 'Daily hours')} ·{' '}
          {times.map((v) => v.start + '–' + v.end).join(' / ')}
        </div>
      )}
      {s.lastEntry && (
        <div>
          {t('最後入場', 'Last admission')} · {s.lastEntry}
        </div>
      )}
      <small>
        {t('展期核對', 'Dates checked')} · {stamp(e.date_verified_at)} HKT
      </small>
      {detail && (
        <>
          {!!e.weekly_closed_days?.length && (
            <div>
              {t('例休（特別安排除外）', 'Weekly closure unless overridden')} ·{' '}
              {e.weekly_closed_days
                .map((d) =>
                  t(
                    '週' + '日一二三四五六'[d],
                    ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d],
                  ),
                )
                .join(' / ')}
            </div>
          )}
          {e.special_closure_dates?.includes(s.date) && (
            <div>{t('特別休館', 'Special closure')}</div>
          )}
          {e.special_opening_hours?.[s.date] && (
            <div>{t('特別開放安排', 'Special hours')}</div>
          )}
          {e.date_evidence && e.date_evidence !== range && !permanent && (
            <div>
              {t('展期依據', 'Date evidence')} · {e.date_evidence}
            </div>
          )}
          {!!e.date_conflicts?.length && (
            <div>
              {t(
                '來源日期有差異，請核對官網',
                'Conflicting dates. Check the official page.',
              )}
            </div>
          )}
          <div className="wrap">
            {[e.date_source_url, e.hours_source_url].map(
              (url, i) =>
                safeUrl(url) && (
                  <a key={i} href={url} target="_blank" rel="noreferrer">
                    {i
                      ? t('開館資料', 'Opening hours')
                      : t('展期來源', 'Date source')}{' '}
                    ↗
                  </a>
                ),
            )}
          </div>
        </>
      )}
    </div>
  )
}
