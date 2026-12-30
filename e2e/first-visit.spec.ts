import { test, expect } from '@playwright/test'

// smoke.spec.ts と違い localStorage を事前に埋めない（本当の初回訪問）
test.describe('初回訪問', () => {
  test('取り込み画面には紹介動画もツアーも重ならず、動画はヘルプから開ける', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('button', { name: 'ファイルを選択' })).toBeVisible()
    // 保存値の読み込み（最後に rp_visited を記録する）が終わってもオーバーレイが出ないこと
    await page.waitForFunction(() => localStorage.getItem('rp_visited') === '1')
    await expect(page.locator('.introjs-tooltip')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'ガイドツアーを開始 →' })).toHaveCount(0)

    await page.getByRole('button', { name: 'ヘルプを表示' }).click()
    await page.getByRole('dialog').getByRole('button', { name: /動画/ }).click()
    await expect(page.getByRole('button', { name: 'スキップ' })).toBeVisible()
  })

  test('サンプルは1回の操作で結果まで進み、案内が本文に重ならない', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: /経歴書サンプル/ }).click()
    await expect(page.getByText('検出結果')).toBeVisible({ timeout: 15000 })
    await page.waitForTimeout(1200)
    await expect(page.locator('.introjs-overlay, .introjs-tooltip')).toHaveCount(0)
  })
})
