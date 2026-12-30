import type { Category, EventData, Tr, Slot } from './model.ts'

// A future provider receives only the minimum explicit inputs, never an origin.
export interface LiveProvider {
  search(
    request: { categories: Category[]; slots: Slot[] },
    signal: AbortSignal,
  ): Promise<EventData[]>
}
export const discovery = {
  mode: 'database',
  live: undefined as LiveProvider | undefined,
}
export function portals(categories: Category[], t: Tr) {
  const links: [string, string][] = []
  if (categories.includes('language') || categories.includes('social'))
    links.push([
      'Meetup · ' + t('語言交流', 'Language exchange'),
      'https://www.meetup.com/hk-cwb-language-exchange/',
    ])
  if (categories.includes('lgbtq') || categories.includes('friendly'))
    links.push(
      ['Encompass HK', 'https://encompasshk.com/'],
      ['HKLGFF', 'https://www.hklgff.hk/'],
    )
  if (categories.includes('tech') || categories.includes('startup'))
    links.push(['InvestHK', 'https://www.investhk.gov.hk/en/events/'])
  return [
    ...links,
    ['HKDC', 'https://www.hkdesigncentre.org/en/whats-on/current-and-upcoming'],
    ['PMQ', 'https://www.pmq.org.hk/'],
    [
      t('香港旅遊發展局', 'Discover Hong Kong'),
      'https://www.discoverhongkong.com/eng/events.html',
    ],
  ]
}
export function evidence(e: EventData, t: Tr) {
  return {
    official: t('官方來源', 'Official source'),
    cross_verified: t('獨立交叉核實', 'Cross-verified'),
    third_party: t('第三方刊登', 'Third-party listing'),
    unverified: t('尚未核實', 'Unverified'),
  }[e.verification_status || 'unverified']
}
