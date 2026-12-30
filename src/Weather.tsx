import { useEffect, useState } from 'react'
import { day, stamp, type Tr, type Lang } from './model.ts'
export function Weather({
  lang,
  t,
  date = day(),
}: {
  lang: Lang
  t: Tr
  date?: string
}) {
  const [note, change] = useState('…')
  useEffect(() => {
    const controller = new AbortController()
    change('…')
    fetch(
      'https://data.weather.gov.hk/weatherAPI/opendata/weather.php?dataType=fnd&lang=' +
        { 'zh-Hans': 'sc', 'zh-Hant': 'tc', en: 'en' }[lang],
      { signal: controller.signal },
    )
      .then((r) => r.json())
      .then((v) => {
        const entry = v.weatherForecast.find(
          (f: { forecastDate: string }) =>
            f.forecastDate === date.replaceAll('-', ''),
        )
        if (!entry || Date.now() - Date.parse(v.updateTime) > 86400000)
          throw Error()
        change(
          date +
            ' · ' +
            entry.forecastWeather +
            ' · ' +
            stamp(v.updateTime) +
            ' HKT',
        )
      })
      .catch(() => {
        if (!controller.signal.aborted)
          change(
            t('所選日期預報未能取得', 'Forecast unavailable for this date'),
          )
      })
    return () => controller.abort()
  }, [date, lang])
  return (
    <p className="notice">
      <a
        href="https://www.hko.gov.hk/en/wxinfo/currwx/fnd.htm"
        target="_blank"
        rel="noreferrer"
      >
        {t('香港天文台', 'HKO')} ↗
      </a>{' '}
      · {note}
    </p>
  )
}
