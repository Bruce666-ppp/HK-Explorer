export type Lang = 'zh-Hant' | 'zh-Hans' | 'en'
export type Tr = (tc: string, en?: string) => string
export const labels = {
  art: ['藝術展', 'Exhibitions'],
  music: ['音樂', 'Music'],
  show: ['表演', 'Theatre'],
  film: ['電影', 'Cinema'],
  workshop: ['工作坊', 'Workshops'],
  museum: ['博物館', 'Museums'],
  design: ['設計', 'Design'],
  architecture: ['建築', 'Architecture'],
  tech: ['科技 / AI', 'Tech / AI'],
  walk: ['城市漫遊', 'City walks'],
  outdoor: ['戶外與自然', 'Outdoor & nature'],
  food: ['美食與生活', 'Food & lifestyle'],
  social: ['社交與聯誼', 'Social & networking'],
  language: ['語言交流', 'Language exchange'],
  friendly: ['LGBTQ+ 友善', 'LGBTQ+ friendly'],
  heritage: ['文化與歷史', 'Culture & heritage'],
  startup: ['創業', 'Entrepreneurship'],
  lgbtq: ['LGBTQ+ 活動', 'LGBTQ+ events'],
  market: ['市集與快閃', 'Markets & pop-ups'],
  sports: ['運動與健康', 'Sports & wellness'],
  festival: ['節慶', 'Festivals'],
  family: ['親子', 'Family'],
  other: ['其他', 'Other'],
}
export type Category = keyof typeof labels
export const regions = {
  hk: ['香港島', 'Hong Kong Island'],
  kl: ['九龍', 'Kowloon'],
  nt: ['新界', 'New Territories'],
}
export const areas: Record<string, string[]> = {
  hk: [
    '中西區|Central & Western',
    '灣仔區|Wan Chai',
    '東區|Eastern',
    '南區|Southern',
  ],
  kl: [
    '油尖旺區|Yau Tsim Mong',
    '深水埗區|Sham Shui Po',
    '九龍城區|Kowloon City',
    '黃大仙區|Wong Tai Sin',
    '觀塘區|Kwun Tong',
  ],
  nt: [
    '葵青區|Kwai Tsing',
    '荃灣區|Tsuen Wan',
    '屯門區|Tuen Mun',
    '元朗區|Yuen Long',
    '北區|North',
    '大埔區|Tai Po',
    '沙田區|Sha Tin',
    '西貢區|Sai Kung',
    '離島區|Islands',
  ],
}
export const districtKeys = (region?: string) =>
  (region ? areas[region] : Object.values(areas).flat()).map(
    (a) => a.split('|')[0],
  )
export const districts = districtKeys()
export const options = {
  kind: {
    any: ['全部活動', 'All events'],
    single_session: ['單次活動', 'Single events'],
    multi_session: ['多場活動', 'Multiple sessions'],
    ongoing_exhibition: ['長期展覽', 'Long-running exhibitions'],
    recurring: ['週期活動', 'Recurring events'],
    permanent: ['常設展覽', 'Permanent exhibitions'],
  },
  phase: {
    any: ['不限', 'Any'],
    current: ['正在展出', 'On view'],
    upcoming: ['即將開展', 'Upcoming'],
    week: ['7 天內閉展', 'Closing within 7 days'],
    month: ['30 天內閉展', 'Closing within 30 days'],
  },
  booking: {
    any: ['不限', 'Any'],
    no: ['無需預約', 'No booking'],
    yes: ['需提前預約', 'Booking required'],
    open: ['已核實可預約', 'Verified open'],
  },
  sort: {
    closing: ['即將閉展優先', 'Closing first'],
    newest: ['最近開展優先', 'Recently opened'],
    match: ['最匹配', 'Best match'],
    distance: ['最近', 'Nearest'],
    price: ['最便宜', 'Lowest price'],
    soon: ['即將開始', 'Soonest'],
    easy: ['免預約優先', 'No booking first'],
    trust: ['來源可信度', 'Evidence quality'],
  },
  transport: {
    any: ['不限', 'Any'],
    mtr: ['港鐵', 'MTR'],
    bus: ['巴士', 'Bus'],
    walk: ['步行', 'Walk'],
    ferry: ['渡輪', 'Ferry'],
    tram: ['電車', 'Tram'],
    minibus: ['小巴', 'Minibus'],
  },
  mood: {
    any: ['不限', 'Any'],
    quiet: ['安靜', 'Quiet'],
    busy: ['熱鬧', 'Lively'],
  },
  space: {
    any: ['不限', 'Any'],
    indoor: ['室內', 'Indoors'],
    outdoor: ['戶外與自然', 'Outdoor & nature'],
  },
  language: {
    any: ['不限', 'Any'],
    yue: ['粵語', 'Cantonese'],
    zh: ['普通話', 'Mandarin'],
    en: ['英語', 'English'],
  },
  social: { any: ['不限', 'Any'], low: ['低', 'Low'], high: ['高', 'High'] },
}
export interface Point {
  lat: number
  lng: number
}
export interface Station extends Partial<Point> {
  name: string
  en: string
  id: string
  reference?: string
}
export type Flag = 'yes' | 'no' | 'unknown'
export type Session = {
  date: string
  start: string | null
  end: string | null
  flex?: boolean
  lastEntry?: string
  estimated?: boolean
  url?: string
}
export type Windows = [string, string][]
export interface EventData extends Partial<Point> {
  event_type?:
    | 'single_session'
    | 'multi_session'
    | 'ongoing_exhibition'
    | 'recurring'
    | 'permanent'
    | 'unknown'
  exhibition_start_date?: string
  exhibition_end_date?: string
  opening_hours?: Record<string, Windows>
  weekly_closed_days?: number[]
  special_closure_dates?: string[]
  special_opening_hours?: Record<string, Windows>
  last_admission_time?: string
  last_admission_minutes?: number
  date_precision?: string
  date_source_url?: string
  date_verified_at?: string
  date_evidence?: string
  listed_days_only?: boolean
  hours_until?: string
  hours_source_url?: string
  date_conflicts?: unknown[]
  id: string
  title: string
  title_en?: string
  description?: string
  description_en?: string
  categories: Category[]
  organizer?: string
  venue?: string
  venue_en?: string
  address?: string
  address_en?: string
  hours?: string
  hours_en?: string
  closures?: string
  venue_source?: string
  district?: string
  region?: string
  sessions: Session[]
  time_zone: 'Asia/Hong_Kong'
  currency: 'HKD'
  ticket_price_min?: number
  ticket_price_max?: number
  price_text?: string
  free_status: Flag
  booking_required: Flag
  booking_status:
    'open' | 'closed' | 'sold_out' | 'waitlist' | 'not_open' | 'unknown'
  booking_url?: string
  booking_deadline?: string
  booking_evidence?: string
  account?: Flag
  official_url?: string
  source_name: string
  source_url: string
  fetched_at: string
  verified_at?: string
  source_id?: string
  also_from?: string[]
  last_verified_at?: string
  verification_status?:
    'official' | 'cross_verified' | 'third_party' | 'unverified'
  data_freshness?: 'recent' | 'stale'
  confidence: number
  source_type: string
  last_seen_at: string
  cancellation_state: string
  language?: string
  accessibility?: string
  original_text?: string
  raw_source_reference: string
  category_evidence?: string
  links?: string[]
  mood?: string
  space?: string
  social?: string
}
export interface Source {
  name: string
  url: string
  at: string
  count: number
  error?: string
  attempt?: string
  method?: string
  periods?: number
  duplicates?: number
  stale?: boolean
}
export interface Dataset {
  version: number
  events: EventData[]
  stations: Station[]
  sources: Source[]
  credit: string
}
export interface Slot {
  from: string
  to: string
  start: string
  end: string
  weekly: number[]
}
export interface SearchIntent {
  q: string
  selectedDistricts: string[]
  slots: Slot[]
  categories: Category[]
  budget: number
  allCosts: boolean
  free: boolean
  station: string
  place: string
  booking: string
  deadline: string
  advance: number
  noAccount: boolean
  sort: string
  kind: string
  phase: string
  people: number
  duration: number
  travel: number
  walking: number
  transport: (keyof typeof options.transport)[]
  mood: string
  space: string
  language: string
  accessible: boolean
  social: string
  buffer: number
  weights: {
    time: number
    cost: number
    evidence: number
    distance: number
    interest: number
  }
}
export type Patch = Partial<SearchIntent>
export const initial: SearchIntent = {
  q: '',
  selectedDistricts: districts,
  slots: [],
  categories: [],
  budget: 1000,
  allCosts: false,
  free: false,
  station: '',
  place: '',
  booking: 'any',
  deadline: '',
  advance: 0,
  noAccount: false,
  sort: 'match',
  kind: 'any',
  phase: 'any',
  people: 1,
  duration: 0,
  travel: 0,
  walking: 0,
  transport: [],
  mood: 'any',
  space: 'any',
  language: 'any',
  accessible: false,
  social: 'any',
  buffer: 15,
  weights: { time: 3, cost: 2, evidence: 4, distance: 2, interest: 3 },
}
export const day = (t = Date.now()) =>
  new Date(t + 28800000).toISOString().slice(0, 10)
export const shift = (d: string, n: number) =>
  day(Date.parse(d + 'T00:00:00+08:00') + n * 86400000)
export const weekday = (d: string) => new Date(d + 'T00:00:00Z').getUTCDay()
export function slot(d = day(), to = d, start = '', end = ''): Slot {
  return { from: d, to, start, end, weekly: [] }
}
export function preset(p: string, d = day()) {
  const sat = shift(d, (6 - weekday(d)) % 7)
  return p === 'weekend'
    ? slot(weekday(d) === 0 ? d : sat, weekday(d) === 0 ? d : shift(sat, 1))
    : slot(shift(d, p === 'tomorrow' ? 1 : 0))
}
export function toggle<T>(list: T[], item: T) {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item]
}
export const keys = <T extends object>(o: T) => Object.keys(o) as (keyof T)[]
export const pick = (t: Tr, pair: string[]) => t(pair[0], pair[1])
export const stamp = (s?: string) =>
  s
    ? new Date(Date.parse(s) + 28800000)
        .toISOString()
        .slice(0, 16)
        .replace('T', ' ')
    : '—'
export const fresh = (s?: string, now = Date.now()) =>
  !!s && now - Date.parse(s) < 36 * 3600000 && Date.parse(s) <= now + 60000
export const asset = import.meta.env?.BASE_URL || '/HK-Explorer/'
