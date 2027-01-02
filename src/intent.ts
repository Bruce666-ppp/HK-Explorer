import { rainbow } from './keywords.ts'
import { geography } from './geography.ts'
import {
  day,
  keys,
  preset,
  shift,
  slot,
  weekday,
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
  friendly: /LGBTQ?\+?[- ]?(友善|friendly)/i,
  lgbtq: rainbow,
  festival: /節慶|节庆|festival/i,
  sports: /運動|运动|健身|sports|wellness/i,
  market: /市集|快閃|快闪|markets?|pop.up/i,
  startup: /創業|创业|start.up|startup|entrepreneur/i,
  family: /親子|亲子|小朋友|family/i,
  heritage: /文化遺產|文化遗产|歷史|历史|heritage/i,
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
  const cats = keys(patterns).filter(
    (c) =>
      patterns[c]!.test(a) && !(c === 'lgbtq' && patterns.friendly!.test(a)),
  )
  if (cats.includes('lgbtq')) {
    p.q = ''
    if (/同志[電电]影|同志文化/.test(a)) cats.splice(0, cats.length, 'lgbtq')
  }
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
  const selected = geography(a, q.selectedDistricts)
  if (selected) p.selectedDistricts = selected
  for (const s of stations)
    if (
      a.includes(s.name + '站') ||
      a.toLowerCase().includes(s.en.toLowerCase() + ' station')
    ) {
      p.station = s.id
      p.place = ''
    }
  const modes = {
    mtr: /港[鐵铁]|mtr/i,
    bus: /巴士|\bbus\b/i,
    walk: /步行|行路|\bwalk(?:ing)?\b/i,
    ferry: /渡[輪轮]|ferry/i,
    tram: /[電电][車车]|叮叮|tram/i,
    minibus: /小巴|minibus/i,
  }
  const matches = keys(modes).filter((k) => modes[k].test(a))
  if (matches.length) p.transport = matches
  if (/交通不限|不限交通|any (mode|transport)/i.test(a)) p.transport = []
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
      if (/單程|单程|交通|[車车]程|travel|commute|one.way/i.test(a))
        p.travel = Math.min(720, n * (/分|min/i.test(dur[2]) ? 1 : 60))
      else p.duration = Math.min(1440, n * (/分|min/i.test(dur[2]) ? 1 : 60))
  }
  const people = a.match(/(\d+)\s*(?:人|people)/)
  if (people) p.people = Math.min(100, Math.max(1, +people[1]))
  if (!Object.keys(p).length) p.q = a
  return p
}
