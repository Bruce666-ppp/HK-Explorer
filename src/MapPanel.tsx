import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { type Tr, type EventData } from './model.ts'
interface Props {
  events: EventData[]
  t: Tr
  selected?: string
  select?: (id: string) => void
}
export default function MapPanel({ events, t, selected, select }: Props) {
  const host = useRef<HTMLDivElement>(null),
    [error, fail] = useState(false)
  const map = useRef<L.Map | null>(null),
    markers = useRef(new Map<string, L.Marker>()),
    onPick = useRef(select)
  onPick.current = select
  const valid = events.filter((e) => e.lat && e.lng)
  const signature = valid.map((e) => [e.id, e.lat, e.lng].join()).join('|')
  useEffect(() => {
    if (!host.current || !valid.length) return
    const m = L.map(host.current, {
      scrollWheelZoom: false,
      zoomAnimation: false,
      fadeAnimation: false,
      attributionControl: true,
    })
    map.current = m
    const group = new Map<string, EventData[]>()
    for (const e of valid) {
      const key = e.lat + ',' + e.lng
      group.set(key, [...(group.get(key) || []), e])
    }
    const l = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    })
    l.on('tileerror', () => fail(true))
    l.addTo(m)
    const bounds = L.latLngBounds([])
    for (const list of group.values()) {
      const e = list[0],
        point = L.latLng(e.lat!, e.lng!)
      bounds.extend(point)
      const mk = L.marker(point, {
        zIndexOffset: list[0] === valid[0] ? 10000 : 0,
        riseOnHover: true,
        title: (e.venue || e.title) + ' · ' + list.length,
        icon: L.divIcon({
          className: 'mapdot',
          iconSize: [35, 35],
          html: String(list.length),
        }),
      }).addTo(m)
      const box = document.createElement('div')
      box.className = 'balloon'
      for (const event of list) {
        const el = document.createElement('button')
        el.textContent = t(event.title, event.title_en)
        el.onclick = () => onPick.current?.(event.id)
        box.append(el)
        markers.current.set(event.id, mk)
      }
      mk.bindPopup(box, { maxWidth: 260, autoPan: false })
      mk.on('click', () => onPick.current?.(list[0].id))
    }
    m.fitBounds(bounds, { padding: [25, 25], maxZoom: 15 })
    const observer = new ResizeObserver(() => m.invalidateSize())
    observer.observe(host.current)
    return () => {
      observer.disconnect()
      m.remove()
      map.current = null
      markers.current.clear()
    }
  }, [signature, t('語', 'EN')])
  useEffect(() => {
    const mk = markers.current.get(selected || '')
    if (mk && map.current) {
      const m = map.current
      m.panTo(m.unproject(m.project(mk.getLatLng()).subtract([0, 65])), {
        animate: false,
      })
      mk.openPopup()
    }
  }, [selected, signature])
  return (
    <div className="mapbox">
      {valid.length > 0 && (
        <div
          className="map"
          ref={host}
          aria-label={t('活動地圖', 'Event map')}
        />
      )}
      <small>
        {valid.length} {t('個活動有座標', 'events mapped')} ·{' '}
        {events.length - valid.length}{' '}
        {t('個缺少座標，僅列文字', 'without coordinates, listed only')}
      </small>
      {error && (
        <small className="warn">
          {t(
            '底圖未完全載入，仍可查看列表及外部地圖。',
            'Basemap unavailable. Use the list and external map links.',
          )}
        </small>
      )}
    </div>
  )
}
