import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { districtKeys, initial, slot, type Dataset } from '../src/model.ts'
import { search, bounds, fit } from '../src/search.ts'
import { interpret } from '../src/intent.ts'
import { verifiedLink } from '../src/links.ts'
const data: Dataset = JSON.parse(readFileSync('public/data.json', 'utf8'))
const at = Date.parse(data.sources[0].at),
  t = (v: string) => v
test('public snapshot integrity and no simulated inventory', () => {
  assert.ok(data.events.length > 0)
  assert.equal(new Set(data.events.map((v) => v.id)).size, data.events.length)
  for (const e of data.events) {
    assert.ok(
      ['government', 'institution', 'third_party'].includes(e.source_type),
    )
    assert.ok(e.source_id && e.source_url.startsWith('https://'))
    assert.equal(e.booking_status, 'unknown')
    assert.ok(!e.booking_url || verifiedLink(e.booking_url))
    assert.equal(
      new Set(e.sessions.map((s) => [s.date, s.start].join())).size,
      e.sessions.length,
    )
    if (e.free_status === 'yes') assert.equal(e.ticket_price_max, 0)
    assert.ok(
      e.ticket_price_min === undefined ||
        e.ticket_price_min <= (e.ticket_price_max ?? 0),
    )
  }
})
test('free, no reservation and region filters remain strict on public snapshot', () => {
  const rows = search(
    data.events,
    {
      ...initial,
      selectedDistricts: districtKeys('hk'),
      booking: 'no',
      free: true,
    },
    data.stations,
    t,
    at,
  )
  for (const { e, s, checks } of rows) {
    assert.equal(e.region, 'hk')
    assert.equal(e.free_status, 'yes')
    assert.notEqual(e.booking_required, 'yes')
    if (e.booking_required === 'unknown') assert.ok(checks.includes('預約要求'))
    assert.ok(fit(s, [], at))
  }
})
test('day boundary, slot intersection and held preferences', () => {
  const preferences = {
    ...initial,
    slots: [slot('2026-12-29', '2026-12-29', '09:00', '20:00')],
    budget: 200,
  }
  const update = interpret(
    '不要九龙，换几个港岛的，回家最好能坐港铁。',
    preferences,
  )
  assert.deepEqual(update.selectedDistricts, districtKeys('hk'))
  assert.deepEqual(update.transport, ['mtr'])
  assert.equal(update.budget, undefined)
  assert.equal(update.slots, undefined)
  const { end, start } = bounds({
    date: '2027-01-01',
    start: '23:00',
    end: '01:00',
  })
  assert.equal(end - start, 7200000)
})
test('unknown prices are always flagged, including at budget zero', () => {
  const rows = search(
    data.events,
    { ...initial, budget: 0 },
    data.stations,
    t,
    at,
  )
  for (const r of rows)
    if (r.e.ticket_price_min === undefined) assert.ok(r.checks.includes('票價'))
    else assert.equal(r.e.ticket_price_min, 0)
})
