import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { readFileSync } from 'node:fs'
import type { Dataset } from '../src/model.ts'
const snapshot: Dataset = JSON.parse(readFileSync('public/data.json', 'utf8'))
const when = new Date(snapshot.sources[0].at)
async function load(p: Page) {
  await p.clock.install({ time: when })
  await p.route('https://tile.openstreetmap.org/**', (r) => r.abort())
  await p.goto('./')
  await expect(p.locator('.event').first()).toBeVisible()
}
test('discovery / continuity between filters, chat and removable chips', async ({
  page: p,
}) => {
  await load(p)
  const input = p.locator('.search input')
  for (const text of [
    '明天下午2-7点看设计展，预算150港币',
    '不要九龙，只要港岛，再便宜一点，最好不用预约',
  ]) {
    await input.fill(text)
    await input.press('Enter')
  }
  const chips = p.locator('.chips')
  await expect(chips).toContainText('14:00–19:00')
  await expect(chips).toContainText('HK$120')
  await expect(chips).toContainText('港島')
  await chips.getByText('設計').click()
  await expect(chips).not.toContainText('設計')
  await expect(chips).toContainText('藝術展')
  await expect(p.locator('aside input[aria-label="預算"]')).toHaveValue('120')
  await p.locator('aside .link').first().click()
  await expect(p.locator('aside [type=range]').first()).toHaveValue('1000')
})
test('mobile drawer + keyboard dismissal + no horizontal overflow', async ({
  page: p,
}) => {
  await p.setViewportSize({ width: 390, height: 844 })
  await load(p)
  await p.locator('.fab').click()
  const dialog = p.locator('dialog')
  await dialog.getByText('自訂日期及時段').click()
  await dialog.getByText('自訂日期及時段').click()
  await expect(dialog.locator('input[type=time]')).toHaveCount(4)
  await dialog.getByText('音樂', { exact: true }).click()
  await p.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(p.locator('.chips')).toContainText('音樂')
  for (const width of [320, 390, 768, 1024, 1440]) {
    await p.setViewportSize({ width, height: 840 })
    expect(
      await p.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width)
  }
})
test('map pins and list selection survive tile failure', async ({
  page: p,
}) => {
  await load(p)
  await p.locator('.views button').nth(1).click()
  const marker = p.locator('.mapdot').first()
  await marker.click()
  await expect(p.locator('.mapbox .warn')).toBeVisible()
  await expect(p.locator('.balloon button').first()).toBeVisible()
  await p.locator('.balloon button').first().click()
  await p.locator('.mapbox + button').click()
  await expect(p.locator('dialog')).toContainText('未核實')
  await p.keyboard.press('Escape')
  await p.locator('.views button').last().click()
  await expect(p.locator('.timeline').first()).toBeVisible()
})
test('save, compare, retain tags and private URL review', async ({
  page: p,
}) => {
  await load(p)
  await p.locator('.save').first().click()
  await p.locator('.event').first().getByText('比較').click()
  await p.locator('.event').nth(1).getByText('比較').click()
  await p.locator('.compare button').first().click()
  await expect(p.locator('dialog .notice')).toHaveCount(2)
  await p.keyboard.press('Escape')
  await p.locator('.compare button').last().click()
  await p.locator('nav a').nth(2).click()
  await p.getByLabel('私人標籤').fill('旅程')
  await p.reload()
  await expect(p.getByLabel('私人標籤')).toHaveValue('旅程')
  await p.getByLabel('活動網址').fill('javascript:alert(1)')
  await p.getByText('解析', { exact: true }).click()
  await expect(p.getByRole('alert')).toBeVisible()
  await p
    .getByLabel('活動網址')
    .fill('https://www.lcsd.gov.hk/?title=Local&date=2027-01-01')
  await p.getByText('解析', { exact: true }).click()
  await p.getByText('確認並存入本機').click()
  await expect(p.getByText('用戶提供', { exact: false })).toBeVisible()
})
test('real event details, calendar download and conflict warning', async ({
  page: p,
}) => {
  await load(p)
  await p.locator('.event h3 button').first().click()
  await p.getByText('加入行程', { exact: true }).click()
  await p.getByText('查看行程', { exact: true }).click()
  await expect(p.locator('.leg')).toHaveCount(1)
  const first = p.locator('.leg')
  const exportButton = p.getByText('匯出日曆')
  if (await exportButton.isDisabled()) {
    await first.getByLabel('到達').fill('14:00')
    await first.getByLabel('停留分鐘').fill('60')
  }
  const download = p.waitForEvent('download')
  await exportButton.click()
  expect(readFileSync(await (await download).path(), 'utf8')).toContain(
    'STATUS:TENTATIVE',
  )
  await first.getByLabel('到達').fill('00:00')
  await expect(first.getByRole('alert').first()).toBeVisible()
  await expect(exportButton).toBeDisabled()
  await p.reload()
  await expect(p.locator('.leg').getByLabel('到達')).toHaveValue('00:00')
})
test('three locales, keyboard and dark theme persist', async ({ page: p }) => {
  await load(p)
  await p.getByLabel('Language').selectOption('zh-Hans')
  await expect(p.locator('nav a').first()).toContainText('探索活动')
  await p.getByLabel('Language').selectOption('en')
  await p.getByLabel('Switch theme').click()
  await p.reload()
  await expect(p.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(p.locator('nav a').first()).toContainText('Discover')
  const button = p.locator('.event h3 button').first()
  await button.focus()
  await p.keyboard.press('Enter')
  await expect(p.locator('dialog')).toBeVisible()
  await p.keyboard.press('Escape')
  await expect(p.locator('dialog')).toHaveCount(0)
})
test('empty, failed request and stale snapshot', async ({ page: p }) => {
  let mode = 'empty'
  await p.route('**/data.json', async (r) => {
    if (mode === 'fail') return r.abort()
    const data = {
      ...snapshot,
      last_success: '2020-02-02T00:00:00Z',
      events: mode === 'empty' ? [] : snapshot.events,
      sources: snapshot.sources.map((s) => ({
        ...s,
        at: '2020-02-02T00:00:00Z',
      })),
    }
    return r.fulfill({ json: data })
  })
  await p.goto('./')
  await expect(p.getByText('快照中沒有活動')).toBeVisible()
  mode = 'fail'
  await p.reload()
  await expect(p.getByText('資料載入失敗', { exact: false })).toBeVisible()
  mode = 'stale'
  await p.getByText('重試').click()
  await expect(p.getByText('部分來源更新失敗', { exact: false })).toBeVisible()
})
test('key accessibility checks', async ({ page: p }) => {
  await load(p)
  for (const mode of ['light', 'dark']) {
    if (mode === 'dark') await p.locator('header .icon').click()
    const a = await new AxeBuilder({ page: p })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze()
    expect
      .soft(
        a.violations.map((x) => [
          x.id,
          x.nodes.slice(0, 2).map((y) => [y.target, y.failureSummary]),
        ]),
      )
      .toEqual([])
  }
})
test.describe('installed site', () => {
  test.use({ serviceWorkers: 'allow' })
  test('offline reload from last good snapshot', async ({
    page: p,
    context,
  }) => {
    await load(p)
    await p.evaluate(async () => {
      await navigator.serviceWorker.ready
    })
    await p.reload()
    await expect(p.locator('.event').first()).toBeVisible()
    await context.setOffline(true)
    await p.reload()
    await expect(p.getByText('正使用上次快照', { exact: false })).toBeVisible()
    await context.setOffline(false)
    await expect(p.locator('.event').first()).toBeVisible()
  })
})
test('assistant remembers a viewed event and synchronizes follow-ups', async ({
  page: p,
}) => {
  await load(p)
  const heading = await p.locator('.event h3').first().innerText()
  await p.locator('.event h3 button').first().click()
  await p.keyboard.press('Escape')
  await p.locator('.talk').click()
  const prompt = p.locator('dialog .search input')
  await prompt.fill('明天還能報名嗎？')
  await prompt.press('Enter')
  await expect(p.locator('dialog [aria-live]')).toContainText(heading)
  await expect(p.locator('dialog [aria-live]')).toContainText('未核實')
  await prompt.fill('明天 14:00-17:00，電影，預算150港幣')
  await prompt.press('Enter')
  await expect(p.locator('dialog .chips')).toContainText('HK$150')
  await p.keyboard.press('Escape')
  await expect(p.locator('.results .chips')).toContainText('電影')
})
test('three-screen journey with two stops, manual edits and reordering', async ({
  page: p,
}) => {
  await load(p)
  for (let i = 0; i < 2; i++) {
    await p.locator('.event h3 button').nth(i).click()
    await p.getByText('加入行程', { exact: true }).click()
    await p.keyboard.press('Escape')
  }
  await p.locator('nav a').nth(1).click()
  const legs = p.locator('.leg')
  await expect(legs).toHaveCount(2)
  const name = await legs.nth(1).locator('h3').innerText()
  await legs.nth(1).getByLabel('前往本站分鐘').fill('35')
  await legs.nth(1).getByLabel('往上移').click()
  await expect(legs.first().locator('h3')).toHaveText(name)
  await expect(legs.first().getByLabel('前往本站分鐘')).toHaveValue('35')
  // Reordering two live suggestions is not necessarily a conflict.
  await legs.nth(1).getByLabel('到達').fill('')
  await expect(legs.nth(1).getByRole('alert').first()).toBeVisible()
})
test('unavailable optional loopback model leaves discovery usable', async ({
  page: p,
}) => {
  await p.route('http://127.0.0.1:11434/**', (r) => r.abort())
  await load(p)
  await p.locator('nav a').last().click()
  await p.getByText('讀取本機模型').click()
  await expect(p.getByText('本機模型未能使用', { exact: false })).toBeVisible()
  await p.locator('nav a').first().click()
  await expect(p.locator('.event').first()).toBeVisible()
})
