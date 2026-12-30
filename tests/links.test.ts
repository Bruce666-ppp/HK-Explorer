import test from 'node:test'
import assert from 'node:assert/strict'
import {
  bookingReply,
  extract,
  routeLink,
  safeUrl,
  verifiedLink,
} from '../src/links.ts'
import { distance } from '../src/search.ts'
import { initial, type EventData } from '../src/model.ts'
test('only specific URBTIX resources are booking links', () => {
  assert.ok(verifiedLink('https://www.urbtix.hk/event-detail/15995/'))
  for (const bad of [
    'https://www.urbtix.hk/',
    'https://www.urbtix.hk/venue-detail/12/',
    'https://www.urbtix.hk.foo.com/event-detail/10',
  ])
    assert.equal(verifiedLink(bad), undefined)
})
test('user links parsed locally, invalid inputs rejected', () => {
  for (const bad of [
    'javascript:foo',
    'http://127.0.0.1',
    'https://localhost',
    'https://127.0.0.1/',
    'https://user@host.hk/',
  ])
    assert.equal(safeUrl(bad), undefined)
  assert.equal(
    extract('https://www.lcsd.gov.hk/programme?title=Test&date=2027-01-01')
      ?.title,
    'Test',
  )
})
test('F: missing coordinates never yield fake distances', () => {
  assert.equal(distance({ lat: 22.3, lng: 114.1 }, {}), undefined)
  assert.equal(routeLink({} as EventData, initial, []), undefined)
})
test('deadline in HKT independently of inventory', () => {
  const e = {
    booking_deadline: '2027-01-02T12:00:00+08:00',
    booking_status: 'unknown',
  } as EventData
  assert.match(
    bookingReply(e, (s) => s, true, Date.parse('2027-01-01T12:00Z')),
    /符合.*未核實/,
  )
  assert.match(
    bookingReply(e, (s) => s, true, Date.parse('2027-01-01T16:01Z')),
    /已截止/,
  )
})
