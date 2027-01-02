import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { freshness, initial, type Dataset } from '../src/model.ts'
import { interpret } from '../src/intent.ts'
import { matchesText } from '../src/keywords.ts'
import { search } from '../src/search.ts'
const data: Dataset = JSON.parse(readFileSync('public/data.json', 'utf8'))
const at = Date.parse(data.last_success!)
const ago = (hours: number) => new Date(at - hours * 3600000).toISOString()
test('freshness is informational, even on fallback', () => {
  assert.deepEqual(
    [0, 24, 25, 72, 168, 169, -1].map((h) => freshness(ago(h), at)),
    ['recent', 'recent', 'normal', 'check', 'check', 'old', 'unknown'],
  )
  const event = {
    ...data.events[0],
    sessions: [{ date: '2099-01-10', start: '10:00', end: '11:00' }],
    period_end: undefined,
    ticket_price_min: 0,
    free_status: 'yes' as const,
  }
  for (const hours of [1, 73, 180]) {
    const rows = search(
      [{ ...event, fetched_at: ago(hours), fallback: hours > 72 }],
      initial,
      [],
      (s) => s,
      at,
    )
    assert.equal(rows.length, 1)
    assert.deepEqual(rows[0].checks, [])
  }
})
test('multilingual category search and free text use different evidence', () => {
  const tagged = {
    ...data.events[0],
    categories: ['lgbtq' as const],
    organizer: '創意社區',
  }
  for (const query of [
    '同志',
    '酷兒',
    'Queer',
    'LGBT',
    'LGBTQ+',
    'LGBTQIA+',
    '性别多元',
    '彩虹',
    'Pride',
    '多元共融',
  ]) {
    assert.ok(interpret(query, initial).categories?.includes('lgbtq'), query)
    assert.ok(matchesText(tagged, query))
    assert.equal(
      matchesText(
        { ...tagged, categories: ['art'], title: 'Rainbow Pride' },
        query,
      ),
      false,
    )
  }
  assert.ok(matchesText(tagged, '创意社区'))
})
