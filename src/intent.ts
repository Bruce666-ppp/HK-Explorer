import {
  day,
  keys,
  preset,
  shift,
  slot,
  weekday,
  areas,
  initial,
  type Slot,
  type Station,
  type SearchIntent,
  type Category,
  type Patch,
} from './model.ts'
import { epoch } from './search.ts'
const patterns: Partial<Record<Category, RegExp>> = {
  art: /展[覽览]?|art\b|exhibition/i,
  design: /[設设][計计]|design/i,
  music: /音[樂乐]|演唱|concert|music/i,
  show: /演出|表演|[劇剧]|theatre/i,
  film: /[電电]影|film|cinema/i,
  tech: /科技|人工智能|tech|\bAI\b/i,
  architecture: /建[築筑]|architect/i,
  workshop: /工作坊|[創创]客|workshop/i,
  outdoor: /[戶户]外|outdoor/i,
  walk: /漫[遊游]|city walk/i,
  museum: /博物[館馆]|museum/i,
  food: /美食|food/i,
  friendly: /LGBTQ?|彩虹友善/i,
  social: /社交|[聚集][會会]|social/i,
  language: /[語语]言交流|language exchange/i,
}
function timeRange(text: string) {
  const m = text.match(
    /(下午|晚上|上午|am|pm)?\s*(\d{1,2})(?:[:：](\d\d))?\s*(?:[點点時时]|am|pm)?\s*[-–—~至到]\s*(下午|晚上|上午)?\s*(\d{1,2})(?:[:：](\d\d))?\s*(?:[點点時时]|am|pm)?/i,
  )
  if (!m) return
  const fmt = (h: number, mins: string, p: string) =>
    String(h < 12 && /下午|晚上|pm/i.test(p) ? h + 12 : h).padStart(2, '0') +
    ':' +
    (mins || '00')
  const start = fmt(+m[2], m[3], m[1] || (/pm/i.test(m[0]) ? 'pm' : '')),
    end = fmt(+m[5], m[6], m[4] || m[1] || (/pm/i.test(m[0]) ? 'pm' : ''))
  if ([start, end].every((x) => /^([01]\d|2[0-3]):[0-5]\d$/.test(x)))
    return { start, end }
}
export function interpret(
  text: string,
  q: SearchIntent,
  stations: Station[] = [],
  today = day(),
): Patch {
  const a = text.trim(),
    p: Patch = {}
  if (/^(重[設设]|清空|reset|clear all)$/i.test(a)) return { ...initial }
  const dates = [...a.matchAll(/(20\d\d-\d\d-\d\d)/g)]
    .map((m) => m[1])
    .filter((v) => Number.isFinite(epoch(v)) && day(epoch(v)) === v)
  const parts = a
    .replace(/20\d\d-\d\d-\d\d/g, '')
    .split(
      /(?:和|以及|、|,|，|\band\b)\s*(?=(?:每)?(?:週|周|星期|明天|今天|tomorrow|today))/i,
    )
  const slots: Slot[] = []
  for (const part of parts) {
    let when: Slot | undefined
    const wk = part.match(/(每)?(?:週|周|星期)([一二三四五六日天])/)
    if (wk || /saturday|sunday/i.test(part)) {
      const n = wk
        ? Math.max(0, '日一二三四五六'.indexOf(wk[2]))
        : /saturday/i.test(part)
          ? 6
          : 0
      when = slot(shift(today, (n - weekday(today) + 7) % 7))
      if (wk?.[1]) {
        when.weekly = [n]
        when.to = shift(when.from, 84)
      }
    } else if (/週末|周末|weekend/i.test(part)) when = preset('weekend', today)
    else if (/明天|明[早午晚]|tomorrow/i.test(part))
      when = preset('tomorrow', today)
    else if (/今天|今晚|today|tonight/i.test(part)) when = slot(today)
    else if (dates.length) when = slot(dates[0], dates[1] || dates[0])
    const range =
      timeRange(part) ??
      (/下午|afternoon/i.test(part)
        ? { start: '12:00', end: '18:00' }
        : /晚上|今晚|evening/i.test(part)
          ? { start: '18:00', end: '23:59' }
          : undefined)
    if (when) {
      const prev = q.slots[0]
      slots.push({
        ...when,
        ...(range ?? (prev ? { start: prev.start, end: prev.end } : {})),
      })
    } else if (range)
      slots.push(
        ...(q.slots.length ? q.slots : [slot(today)]).map((s) => ({
          ...s,
          ...range,
        })),
      )
  }
  if (slots.length) p.slots = slots
  const cats = keys(patterns).filter((c) => patterns[c]!.test(a))
  if (cats.length)
    p.categories = /加上|也要|also/i.test(a)
      ? [...new Set([...q.categories, ...cats])]
      : cats
  if (/所有類型|所有类型|all categories/i.test(a)) p.categories = []
  const cash = a.match(
    /(?:預算|预算|HK\s*\$|budget|[$])\s*(?:為|为|是|最多)?\s*(\d{1,5})|(\d{1,5})\s*(?:港[幣币元]|元|hkd)/i,
  )
  if (cash) p.budget = Math.min(1000, Number(cash[1] || cash[2]))
  else if (/便宜|平[啲一]|cheaper/i.test(a)) {
    p.budget = Math.floor(q.budget * 0.8)
    p.sort = 'price'
  }
  if (/免費|免费|free\b/i.test(a))
    p.free = !/不限免|不只免|not just free/i.test(a)
  if (/(?:包|連|连|含|計|计).*交通|inclu.*(?:transport|fare)/i.test(a))
    p.allCosts = true
  if (/只[計计].*票|tickets only/i.test(a)) p.allCosts = false
  if (
    /不想.*[預预][約约]|(?:不要|不用|無需|无需|免|毋須|毋须)(?:提前)?[預预][約约]|no (?:advance )?(?:booking|reservation)|without booking/i.test(
      a,
    )
  )
    p.booking = 'no'
  else if (/剩.*[預预][約约]|已核[實实]可|verified open/i.test(a))
    p.booking = 'open'
  else if (
    /可[以]?提前[預预][約约]|接受.*[預预][約约]|[預预][約约].*不限|booking allowed/i.test(
      a,
    )
  )
    p.booking = 'any'
  if (/全港|全香港|all hong kong/i.test(a)) {
    p.region = ''
    p.district = ''
    p.excluded = []
  }
  for (const [r, pat] of [
    ['kl', /九[龍龙]|kowloon/i],
    ['hk', /港[島岛]|hong kong island/i],
    ['nt', /新界|new territories/i],
  ] as const) {
    if (!pat.test(a)) continue
    if (
      new RegExp('(?:不要|排除|avoid |no )(' + pat.source + ')', 'i').test(a)
    ) {
      p.excluded = [...new Set([...(p.excluded || q.excluded), r])]
      if (q.region === r) {
        p.region = ''
        p.district = ''
      }
    } else {
      p.region = r
      p.excluded = (p.excluded || q.excluded).filter((x) => x !== r)
      if (r !== q.region) p.district = ''
    }
  }
  for (const [region, rows] of Object.entries(areas))
    for (const row of rows) {
      const name = row.split('|')[0]
      if (a.includes(name) || a.includes(name.replace('區', '区'))) {
        p.region = region
        p.district = name
      }
    }
  for (const s of stations)
    if (
      a.includes(s.name + '站') ||
      a.toLowerCase().includes(s.en.toLowerCase() + ' station')
    ) {
      p.station = s.id
      p.place = ''
    }
  if (/港[鐵铁]|mtr/i.test(a)) p.transport = 'mtr'
  if (/巴士|bus\b/i.test(a)) p.transport = 'bus'
  if (/步行|walk only/i.test(a)) p.transport = 'walk'
  if (/無障礙|无障碍|accessible/i.test(a)) p.accessible = true
  if (/安[靜静]|避免[擁拥][擠挤]|quiet/i.test(a)) p.mood = 'quiet'
  if (/室[內内]|indoor/i.test(a)) p.space = 'indoor'
  if (/不[要想]太[遠远]|附近|nearby|nearest/i.test(a)) p.sort = 'distance'
  if (/可信|核[實实]程度|confidence/i.test(a)) p.sort = 'trust'
  const dur = a.match(
    /([一兩两二三四五六\d]+)\s*(?:個|个)?\s*(小時|小时|hours?|分鐘|分钟|min)/i,
  )
  if (dur) {
    const n =
      Number(dur[1]) || '零一二三四五六'.indexOf(dur[1].replace(/[兩两]/, '二'))
    if (n > 0)
      p.duration = Math.min(1440, n * (/分|min/i.test(dur[2]) ? 1 : 60))
  }
  const people = a.match(/(\d+)\s*(?:人|people)/)
  if (people) p.people = Math.min(100, Math.max(1, +people[1]))
  if (!Object.keys(p).length) p.q = a
  return p
}
