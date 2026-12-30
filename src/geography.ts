import { areas, districtKeys, districts, keys, regions } from './model.ts'
export function selection(
  selected: string[],
  group: string[],
): boolean | 'mixed' {
  const count = group.filter((k) => selected.includes(k)).length
  return count === group.length ? true : count ? 'mixed' : false
}
export function changeGroup(selected: string[], group: string[]) {
  const add = selection(selected, group) !== true
  return districts.filter((k) =>
    group.includes(k) ? add : selected.includes(k),
  )
}
const fold = (s: string) =>
  s
    .toLowerCase()
    .replace(
      /[区岛龙湾东黄观荃门离]/g,
      (c) => '區島龍灣東黃觀荃門離'['区岛龙湾东黄观荃门离'.indexOf(c)],
    )
export function geography(input: string, current: string[]) {
  const text = fold(input).replace(/黄大仙/g, '黃大仙')
  const names = new Map<string, string[]>()
  for (const k of keys(regions)) {
    for (const name of regions[k]) names.set(fold(name), districtKeys(k))
    for (const pair of areas[k]) {
      const [tc, en] = pair.split('|')
      names.set(tc, [tc])
      names.set(fold(en), [tc])
      if (tc.length > 2) names.set(tc.slice(0, -1), [tc])
    }
  }
  names.set('港島', districtKeys('hk'))
  for (const v of ['全香港', '全港', 'all hong kong']) names.set(v, districts)
  const tokens = [...names.keys()]
    .sort((a, b) => b.length - a.length)
    .map((s) => (/^[a-z]/.test(s) ? '\\b' + s + '\\b' : s))
  const include: string[] = [],
    exclude: string[] = []
  let negative = false,
    last = 0
  for (const m of text.matchAll(new RegExp(tokens.join('|'), 'g'))) {
    const gap = text.slice(last, m.index)
    if (/不要|排除|除咗|唔要|\b(avoid|except|no|exclude)\b/.test(gap))
      negative = true
    else if (!/^[、和及與与\s,+]*$|^\s*and\s*$/.test(gap)) negative = false
    last = m.index! + m[0].length
    if (/^\s*(站|station)/.test(text.slice(last))) continue
    ;(negative ? exclude : include).push(...names.get(m[0])!)
  }
  if (!include.length && !exclude.length) return
  const base = include.length ? include : current
  return districts.filter((k) => base.includes(k) && !exclude.includes(k))
}
