import test from 'node:test'
import assert from 'node:assert/strict'
import {
  initial,
  slot,
  type EventData,
  type SearchIntent,
} from '../src/model.ts'
import { search, epoch } from '../src/search.ts'
import { phase, remaining, visits } from '../src/lifecycle.ts'
const t = (s: string, en?: string) => en || s
const sample = {
  id: 'test-only',
  title: 'Test',
  venue: 'Test',
  district: '灣仔區',
  source_name: 'fixture',
  event_type: 'ongoing_exhibition',
  categories: ['art'],
  confidence: 70,
  booking_required: 'unknown',
  free_status: 'unknown',
  sessions: [],
  fetched_at: '2026-12-28T00:00:00+08:00',
  exhibition_start_date: '2026-12-28',
  exhibition_end_date: '2027-03-31',
} as unknown as EventData
const find = (
  events: EventData[],
  q: Partial<SearchIntent> = {},
  d = '2026-12-28',
) => search(events, { ...initial, ...q }, [], t, epoch(d))
test('single session retains timing and is excluded by exhibition filter', () => {
  const e: EventData = {
    ...sample,
    event_type: 'single_session',
    sessions: [{ date: '2027-01-02', start: '13:00', end: '14:00' }],
  }
  assert.equal(find([e])[0].s, e.sessions[0])
  assert.equal(find([e], { kind: 'ongoing_exhibition' }).length, 0)
})
test('cross-year range, several months, inclusive last day and expiry', () => {
  for (const d of ['2026-12-31', '2027-01-15', '2027-02-10', '2027-03-31']) {
    const rows = find([sample], {
      slots: [slot(d)],
      kind: 'ongoing_exhibition',
      selectedDistricts: ['灣仔區', '觀塘區'],
    })
    assert.equal(rows[0].s.date, d)
    assert.ok(rows[0].checks.includes('Hours'))
  }
  assert.equal(find([sample], {}, '2027-04-01').length, 0)
  assert.equal(remaining(sample, '2027-03-31'), 0)
  assert.equal(find([sample], { selectedDistricts: ['觀塘區'] }).length, 0)
})
test('weekly closure, exception, temporary closure and last admission', () => {
  const e: EventData = {
    ...sample,
    weekly_closed_days: [1],
    special_closure_dates: ['2027-01-12'],
    special_opening_hours: { '2027-01-04': [['10:00', '18:00']] },
    last_admission_time: '17:30',
  }
  assert.equal(visits(e, '2027-01-11').length, 0)
  assert.equal(visits(e, '2027-01-12').length, 0)
  for (const [time, n] of [
    ['09:00', 0],
    ['17:30', 1],
    ['17:31', 0],
  ] as const)
    assert.equal(
      find([e], {
        slots: [
          slot(
            '2027-01-04',
            '2027-01-04',
            time,
            time === '09:00' ? '10:00' : '18:00',
          ),
        ],
      }).length,
      n,
    )
  assert.equal(phase(e, t, '2027-01-11'), 'Closed today')
})
test('open-ended and permanent are distinct and do not invent a closing day', () => {
  const e = { ...sample, exhibition_end_date: undefined }
  assert.equal(phase(e, t, '2027-02-01'), 'End date unannounced')
  assert.equal(find([e], { phase: 'month' }).length, 0)
  const p: EventData = {
    ...e,
    event_type: 'permanent',
    exhibition_start_date: undefined,
  }
  assert.equal(phase(p, t, '2027-02-01'), 'Permanent exhibition')
  assert.equal(remaining(p, '2027-02-01'), undefined)
  assert.equal(
    find([p], { kind: 'permanent', slots: [slot('2028-03-01')] }).length,
    1,
  )
})
test('one card for many days, closing and recent ordering, upcoming and status', () => {
  const b = {
    ...sample,
    id: 'test-b',
    exhibition_start_date: '2026-12-30',
    exhibition_end_date: '2027-01-06',
  }
  assert.equal(
    find([sample], { slots: [slot('2027-01-01', '2027-01-20')] }).length,
    1,
  )
  assert.equal(find([sample, b], { sort: 'closing' })[0].e, b)
  assert.equal(find([sample, b], { sort: 'newest' }, '2027-01-01')[0].e, b)
  assert.equal(find([sample, b], { phase: 'week' }, '2027-01-01').length, 1)
  assert.equal(find([sample, b], { phase: 'upcoming' }).length, 1)
  assert.equal(find([sample, b], { phase: 'current' }).length, 1)
})
