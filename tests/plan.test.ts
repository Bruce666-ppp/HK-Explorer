import { test } from 'node:test'
import assert from 'node:assert/strict'
import { initial, slot, type EventData, type Session } from '../src/model.ts'
import {
  createStop,
  calendar,
  review,
  emptyExtras,
  suggestions,
} from '../src/plan.ts'
import { epoch, type Result } from '../src/search.ts'
const now = epoch('2026-12-28')
const s: Session = { date: '2026-12-30', start: '10:00', end: '11:00' }
const a = {
  id: 'test',
  sessions: [s],
  ticket_price_min: 60,
  ticket_price_max: 90,
  title: '香港，測試\n;' + '展覽'.repeat(40),
  source_url: 'https://data.gov.hk/',
} as EventData
const b = {
  ...a,
  id: 'test-b',
  sessions: [{ ...s, start: '11:10', end: '12:00' }],
}
const x = createStop(a, s, initial, now),
  y = createStop(b, b.sessions[0], initial, now)
const t = (s: string) => s
test('transfer buffer & price range', () => {
  const report = review(
    [x, y],
    [a, b],
    { ...initial, people: 2, budget: 220 },
    emptyExtras,
    t,
    now,
  )
  assert.equal(report.low, 240)
  assert.equal(report.high, 360)
  assert.ok(report.over)
  assert.ok(report.legs[1].warnings.some((x) => x.includes('衝突')))
  assert.ok(report.travelMissing)
})
test('unknown travel cannot be treated as a confirmed total', () => {
  const q = { ...initial, allCosts: true }
  assert.equal(review([x], [a], q, emptyExtras, t, now).uncertain, true)
  assert.equal(
    review([{ ...x, fare: 10 }], [a], q, { back: 12, other: 2 }, t, now)
      .minimum,
    84,
  )
})
test('flexible visits intersect opening and free time', () => {
  const v = createStop(
    a,
    { ...s, flex: true },
    { ...initial, slots: [slot(s.date, s.date, '10:30', '18:00')] },
    now,
  )
  assert.equal(v.arrival, '10:30')
  assert.equal(v.minutes, 30)
})
test('changed or missing session blocked', () => {
  assert.ok(
    review([x], [{ ...a, sessions: [] }], initial, emptyExtras, t, now).legs[0]
      .warnings.length,
  )
  assert.throws(() => calendar([{ ...x, start: '01:00' }], [a], now))
})
test('calendar UTC and RFC line folding', () => {
  const output = calendar([x], [a], now)
  assert.match(output, /DTSTART:20261230T020000Z/)
  assert.match(output, /DTEND:20261230T030000Z/)
  assert.match(output, /STATUS:TENTATIVE/)
  assert.ok(output.includes('\\n\\;'))
  assert.ok(output.split('\r\n').every((l) => Buffer.byteLength(l) <= 75))
})
test('suggestions preserve hand-edited stops and avoid conflicts', () => {
  const list = [x],
    candidates = [
      { e: b, matches: b.sessions, checks: [] },
    ] as unknown as Result[]
  assert.deepEqual(
    suggestions(
      list,
      candidates,
      [a, b],
      initial,
      emptyExtras,
      'cost',
      s.date,
      t,
      now,
    ),
    [],
  )
  assert.equal(list.length, 1)
})
