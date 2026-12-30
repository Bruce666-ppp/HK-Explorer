import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import type { Dataset } from '../src/model.ts'
const data: Dataset = JSON.parse(readFileSync('public/data.json', 'utf8'))
for (const width of [390, 1440]) {
  test(
    'cross-region choices, modes, custom limit and language at ' + width,
    async ({ page: p }) => {
      await p.setViewportSize({ width, height: 850 })
      await p.clock.install({ time: new Date(data.sources[0].at) })
      await p.goto('./')
      await p.locator('.event').first().waitFor()
      const mobile = width === 390
      const open = async () => {
        if (mobile) await p.locator('.fab').click()
      }
      const close = async () => {
        if (mobile) await p.keyboard.press('Escape')
      }
      const panel = p.locator(mobile ? 'dialog' : 'aside')
      await open()
      const area = (id: string) => panel.locator('[data-region="' + id + '"]')
      await expect(area('all')).toHaveAttribute('aria-pressed', 'true')
      await panel.locator('.clear-area').click()
      await expect(panel.locator('.location [role=status]')).toContainText(
        '至少',
      )
      await area('hk').press('Enter')
      await area('kl').click()
      await panel.locator('.districts summary').click()
      await expect(
        panel.locator('[data-district][aria-pressed=true]'),
      ).toHaveCount(9)
      await panel.locator('[data-district="東區"]').click()
      await expect(area('hk')).toHaveAttribute('aria-pressed', 'mixed')
      await panel.locator('.clear-area').click()
      for (const d of ['中西區', '油尖旺區'])
        await panel.locator('[data-district="' + d + '"]').click()
      await panel.locator('.districts summary').click()
      await panel.locator('input[type=search]').fill('Central')
      const station = panel.locator('.location select')
      await expect(station.locator('option')).toHaveCount(2)
      await station.selectOption({ index: 1 })
      await panel
        .locator('.location input[autocomplete=off]')
        .fill('local only')
      await expect(station).toHaveValue('')
      for (const k of ['mtr', 'walk', 'any', 'bus', 'ferry'])
        await panel.locator('[data-mode="' + k + '"]').click()
      await panel.locator('[data-min="45"]').click()
      await panel.locator('.minutes button').last().click()
      await panel.locator('.location input[type=number]').fill('37')
      await close()
      for (const lang of ['zh-Hans', 'en', 'zh-Hant']) {
        await p.getByLabel('Language', { exact: true }).selectOption(lang)
        await open()
        await expect(area('kl')).toHaveAttribute('aria-pressed', 'mixed')
        await expect(panel.locator('.modes [aria-pressed=true]')).toHaveCount(2)
        await expect(panel.locator('.location input[type=number]')).toHaveValue(
          '37',
        )
        expect(
          await p.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width)
        await close()
      }
      await p.locator('.event').first().waitFor()
      const ids = await p
        .locator('.event')
        .evaluateAll((rows) => rows.map((r) => r.id.slice(5)))
      for (const id of ids)
        expect(['中西區', '油尖旺區']).toContain(
          data.events.find((e) => e.id === id)?.district,
        )
    },
  )
}
