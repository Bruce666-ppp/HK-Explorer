import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, slot, type EventData } from '../src/model.ts'
import { interpret } from '../src/intent.ts'
import { search, fit, epoch, status } from '../src/search.ts'
const now = epoch('2026-12-29'),
  t = (s: string) => s
const fixture = {
  id: 'fixture',
  title: 'TEST',
  source_name: 'fixture',
  categories: ['art'],
  confidence: 60,
  fetched_at: new Date(now).toISOString(),
  booking_required: 'unknown',
  free_status: 'unknown',
  booking_status: 'unknown',
  sessions: [{ date: '2026-12-30', start: '16:00', end: '17:00' }],
} as EventData
test('A D: Chinese time window and incremental changes', () => {
  const a = {
    ...initial,
    ...interpret(
      '明天下午 2–7 点，想看设计展，预算 150 港币。',
      initial,
      [],
      '2026-12-29',
    ),
  }
  assert.deepEqual(a.slots, [
    slot('2026-12-30', '2026-12-30', '14:00', '19:00'),
  ])
  assert.equal(a.budget, 150)
  const d = {
    ...a,
    ...interpret('不要九龙，只要港岛，再便宜一点，最好不用预约', a),
  }
  assert.deepEqual(d.categories, ['art', 'design'])
  assert.deepEqual(d.slots, a.slots)
  assert.deepEqual(d.selectedDistricts, ['中西區', '灣仔區', '東區', '南區'])
  assert.equal(d.budget, 120)
  assert.equal(d.booking, 'no')
})
test('B: interests and Saturday', () => {
  const p = interpret(
    '周六 11:00–21:00，300 港币，科技及 LGBTQ+ 友善社交，按可信度',
    initial,
    [],
    '2026-12-29',
  )
  assert.deepEqual(p.categories, ['tech', 'friendly', 'social'])
  assert.equal(p.slots?.[0].from, '2027-01-02')
  assert.equal(p.sort, 'trust')
})
test('C: multiple windows, weekly recurrence and overnight', () => {
  const p = interpret(
    '周三14:00–17:00和周六10:00–20:00 免费',
    initial,
    [],
    '2026-12-29',
  )
  assert.equal(p.slots?.length, 2)
  assert.equal(p.free, true)
  assert.ok(fit(fixture.sessions[0], p.slots!, now))
  assert.equal(
    fit(fixture.sessions[0], [{ ...p.slots![0], weekly: [6] }], now),
    false,
  )
  assert.ok(
    fit(
      { date: '2026-12-30', start: '00:20', end: '01:00' },
      [slot('2026-12-29', '2026-12-29', '22:00', '02:00')],
      now,
    ),
  )
})
test('E: links do not imply booking or free admission', () => {
  const e = { ...fixture, booking_url: 'https://www.urbtix.hk/' }
  assert.equal(status(e), 'unknown')
  assert.equal(search([e], { ...initial, free: true }, [], t, now).length, 0)
  assert.equal(
    search([e], { ...initial, booking: 'open' }, [], t, now).length,
    0,
  )
  assert.ok(
    search([e], { ...initial, booking: 'no' }, [], t, now)[0].checks.includes(
      '預約要求',
    ),
  )
})
test('hard price, time, cancellations, party size', () => {
  const e = { ...fixture, ticket_price_min: 60 }
  assert.equal(
    search([e], { ...initial, people: 2, budget: 100 }, [], t, now).length,
    0,
  )
  assert.equal(search([e], initial, [], t, now + 2 * 86400000).length, 0)
  assert.equal(
    search([{ ...e, cancellation_state: 'cancelled' }], initial, [], t, now)
      .length,
    0,
  )
  assert.equal(search([e], { ...initial, duration: 40 }, [], t, now).length, 0)
})
