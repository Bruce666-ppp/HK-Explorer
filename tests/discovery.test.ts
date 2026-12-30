import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  districtKeys,
  districts,
  initial,
  slot,
  preset,
  day,
  labels,
  type Dataset,
  type SearchIntent,
  type Category,
} from '../src/model.ts'
import { selection, changeGroup, geography } from '../src/geography.ts'
import { interpret } from '../src/intent.ts'
import { search, status, fit } from '../src/search.ts'
import { routeLink } from '../src/links.ts'
import { portals, discovery } from '../src/discovery.ts'

const data: Dataset = JSON.parse(readFileSync('public/data.json', 'utf8'))
const at = Date.parse(data.sources[0].at)
const hk = districtKeys('hk'),
  kl = districtKeys('kl'),
  nt = districtKeys('nt')
const run = (patch: Partial<SearchIntent>) =>
  search(data.events, { ...initial, ...patch }, data.stations, (s) => s, at)
test('HK 18 districts, group on/off, partial to full and back', () => {
  assert.deepEqual(
    [hk.length, kl.length, nt.length, new Set(districts).size],
    [4, 5, 9, 18],
  )
  assert.deepEqual(changeGroup([], hk), hk)
  const both = changeGroup(hk, kl)
  assert.deepEqual(both, [...hk, ...kl])
  assert.deepEqual(changeGroup(districts, hk), [...kl, ...nt])
  assert.equal(selection(changeGroup(both, nt), districts), true)
  const partial = changeGroup(both, [hk[0]])
  assert.equal(selection(partial, hk), 'mixed')
  assert.equal(selection(partial, kl), true)
  assert.equal(selection(partial, nt), false)
  assert.deepEqual(changeGroup(partial, hk), both)
  assert.deepEqual(changeGroup(districts, districts), [])
  assert.equal(run({ selectedDistricts: [] }).length, 0)
})
test('group unions, district exceptions, English, traditional and simplified', () => {
  for (const [text, expected] of [
    ['香港島及九龍', [...hk, ...kl]],
    ['九龙和新界', [...kl, ...nt]],
    ['香港岛加沙田区', [...hk, '沙田區']],
    ['九龍 + 西貢區', [...kl, '西貢區']],
    ['中西區 + 油尖旺區', ['中西區', '油尖旺區']],
    ['九龍城區', ['九龍城區']],
    [
      '新界全部行政區，但排除屯門區和元朗區',
      nt.filter((x) => !['屯門區', '元朗區'].includes(x)),
    ],
    ['Hong Kong Island and Kowloon', [...hk, ...kl]],
    ['Wan Chai and Kwun Tong', ['灣仔區', '觀塘區']],
    ['全香港', districts],
  ] as const) {
    assert.deepEqual(geography(text, []), expected, text)
  }
})
test('real matches only in selected districts, unknown included only across HK', () => {
  for (const selectedDistricts of [hk, [...kl, ...nt], [hk[0], kl[0]]]) {
    const found = run({ selectedDistricts })
    assert.ok(found.length)
    assert.ok(found.every((r) => selectedDistricts.includes(r.e.district!)))
  }
  const unknown = data.events.map((e) => ({ ...e, district: undefined }))
  assert.equal(
    search(unknown, { ...initial, selectedDistricts: hk }, [], (s) => s, at)
      .length,
    0,
  )
  assert.equal(
    search(unknown, initial, [], (s) => s, at).length,
    run({}).length,
  )
})
test('today, tomorrow, specified day and date range use actual HKT sessions', () => {
  const today = day(at)
  for (const window of [
    preset('today', today),
    preset('tomorrow', today),
    slot(today),
    slot(today, preset('tomorrow', today).to),
  ]) {
    const rows = run({ slots: [window] })
    assert.equal(
      rows.length,
      data.events.filter((e) => e.sessions.some((s) => fit(s, [window], at)))
        .length,
    )
    assert.ok(
      rows.every((r) => r.s.date >= window.from && r.s.date <= window.to),
    )
  }
})
test('existing categories, real evidence, budget and booking gates', () => {
  for (const categories of [
    ['design'],
    ['lgbtq'],
    ['tech'],
    ['social', 'language', 'architecture'],
  ] as Category[][]) {
    const matches = run({ categories })
    assert.equal(
      matches.length,
      run({}).filter((r) => categories.some((c) => r.e.categories.includes(c)))
        .length,
    )
  }
  for (const { e } of run({})) {
    assert.ok(e.categories.every((k) => k in labels))
    if (e.source_type === 'third_party') assert.ok(!e.official_url)
    assert.equal(status(e, at), 'unknown')
  }
  assert.equal(run({ booking: 'open' }).length, 0)
  assert.equal(run({ q: 'NO_RESULTS_TEST_09879' }).length, 0)
  assert.ok(
    run({ budget: 80, people: 2 }).every(
      (r) => r.e.ticket_price_min === undefined || r.e.ticket_price_min <= 40,
    ),
  )
})
test('no routes, no invented exclusion or exposure of manual origin', () => {
  const q = interpret('港鐵 + 步行，單程 45 分鐘內', initial)
  assert.deepEqual(q.transport, ['mtr', 'walk'])
  assert.equal(q.travel, 45)
  assert.equal(q.duration, undefined)
  assert.equal(run(q).length, run({}).length)
  const e = data.events.find((x) => x.lat)!
  assert.ok(
    !routeLink(e, { ...initial, place: 'PRIVATE' }, [])!.includes('PRIVATE'),
  )
  assert.equal(routeLink({ ...e, space: 'online' }, initial, []), undefined)
  assert.equal(discovery.live, undefined)
  assert.ok(portals(['lgbtq'], (s) => s).some((x) => x[0] === 'HKLGFF'))
})
test('multiple providers get exposure within each evidence band', () => {
  for (const pending of [true, false]) {
    const rows = run({}).filter((r) => !!r.checks.length === pending)
    const n = new Set(rows.map((r) => r.e.source_name)).size
    assert.equal(new Set(rows.slice(0, n).map((r) => r.e.source_name)).size, n)
  }
})
