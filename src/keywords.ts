import { labels, keys, type Category, type EventData } from './model.ts'
import { translator } from './i18n.ts'
const simplify = translator('zh-Hans')
const normalize = (value: string) =>
  simplify(value.normalize('NFKC')).toLowerCase().trim()
export const rainbow =
  /\b(?:lgbt(?:qia|q|i)?|queer|gay|lesbian|bisexual|transgender|pride)\b\+?|同志(?:[電电]影|文化)?|酷[兒儿]|彩虹|性[別别]多元|同性[戀恋]|性小[眾众]|性少[數数]|多元共融/i
const exactTopic =
  /^(?:lgbt(?:qia|q|i)?\+?|queer|gay|lesbian|bisexual|transgender|pride|同志(?:电影|文化)?|酷儿|彩虹|性别多元|同性恋|性小众|性少数|多元共融)$/i
const aliases: Partial<Record<Category, string[]>> = {
  art: ['art', '展览', '展览会', 'exhibition'],
  film: ['film', '电影节', 'films'],
  workshop: ['讲座', 'workshop', 'lecture', '课程'],
  market: ['市集', '快闪', 'market'],
  tech: ['ai', '科技', '创新', 'technology'],
  language: ['语言交换', '语言交流'],
  social: ['社交', 'networking', '聚会'],
  startup: ['startup', '创业'],
  heritage: ['文化遗产', '历史'],
}
const dictionary = new Map<string, Category>()
for (const k of keys(labels))
  for (const alias of [k, ...labels[k], ...(aliases[k] || [])])
    dictionary.set(normalize(alias), k)
const index = new WeakMap<EventData, string>()
export function matchesText(e: EventData, raw: string) {
  const q = normalize(raw)
  if (!q) return true
  if (exactTopic.test(q)) return e.categories.includes('lgbtq')
  const topic = dictionary.get(q)
  if (topic && e.categories.includes(topic)) return true
  let value = index.get(e)
  if (value === undefined) {
    value = normalize(
      [
        e.title,
        e.title_en,
        e.description,
        e.description_en,
        e.organizer,
        e.venue,
        e.venue_en,
        e.source_name,
        e.address,
        e.address_en,
        e.category_evidence,
        e.district,
        ...(e.tags || []),
        ...(e.aliases || []),
        ...e.categories.flatMap((k) => labels[k] || []),
      ]
        .filter(Boolean)
        .join(' '),
    )
    index.set(e, value)
  }
  return value.includes(q)
}
