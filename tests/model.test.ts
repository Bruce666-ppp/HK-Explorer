import test from 'node:test'
import assert from 'node:assert/strict'
import { day, preset, shift, toggle } from '../src/model.ts'
test('HKT rollover and year boundary', () => {
  assert.equal(day(Date.parse('2026-12-31T16:00Z')), '2027-01-01')
  assert.equal(shift('2027-01-01', -1), '2026-12-31')
})
test('weekend handles Sunday and Monday', () => {
  assert.equal(preset('weekend', '2027-01-03').from, '2027-01-03')
  assert.equal(preset('weekend', '2027-01-04').to, '2027-01-10')
})
test('multi-select is reversible', () =>
  assert.deepEqual(toggle(toggle(['film'], 'art'), 'film'), ['art']))
