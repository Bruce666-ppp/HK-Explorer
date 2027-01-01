import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import type { Dataset } from '../src/model.ts'
test('official M+ exhibition, full dates, holiday exception and localized details', async ({
  page: p,
}) => {
  const snapshot: Dataset = JSON.parse(readFileSync('public/data.json', 'utf8'))
  const event = snapshot.events.find((e) => e.id === 'mplus-here-there')
  test.skip(!event, 'The dated listing has expired')
  await p.clock.install({ time: new Date('2027-01-01T10:00:00+08:00') })
  await p.goto('./')
  await p.locator('aside .period-filters summary').click()
  await p
    .locator('aside .period-filters select')
    .first()
    .selectOption('ongoing_exhibition')
  const input = p.locator('.search input')
  await input.fill('2027-01-02')
  await input.press('Enter')
  const card = p.locator('#card-mplus-here-there')
  await expect(card).toContainText('2026-12-04 – 2027-05-09')
  await expect(card).toContainText('10:00–20:00')
  await expect(card).toContainText('19:30')
  for (const [locale, label] of [
    ['zh-Hans', '展期核对'],
    ['en', 'Dates checked'],
    ['zh-Hant', '展期核對'],
  ]) {
    await p.getByLabel('Language', { exact: true }).selectOption(locale)
    await expect(card).toContainText(label)
  }
  await card.locator('h3 button').click()
  await expect(p.locator('dialog .period')).toContainText('特別開放安排')
  await p.keyboard.press('Escape')
  await input.fill('2027-01-04')
  await input.press('Enter')
  await expect(card).toHaveCount(0)
})
