import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import JSZip from 'jszip'

const text = (who: string, extra = '') =>
  `職務経歴書\n\n氏名：${who}\nメール：someone@example.com\n\n職務経歴\n株式会社サンプル商事（2020年4月 - 現在）\nサンプル商事では桜台プロジェクトを担当。\n上司：森田\n${extra}`
const file = (who: string) => ({
  name: `${who}_職務経歴書.txt`,
  mimeType: 'text/plain',
  buffer: Buffer.from(text(who)),
})

test('Lite: 複数の候補者をまとめて処理し、画面での変更が ZIP に入る', async ({ page }) => {
  const sent: string[] = []
  page.on('request', (r) => sent.push(decodeURIComponent(r.url()) + (r.postData() ?? '')))
  await page.goto('/')
  await page.locator('input[type="file"]').setInputFiles([file('山田太郎'), file('佐藤花子')])
  await expect(page.getByText('検出結果')).toBeVisible({ timeout: 15000 })
  await expect(page.getByText('2/2', { exact: true })).toBeVisible()

  // 1人目の本文から文字を選んで隠す
  await page
    .locator('pre')
    .first()
    .evaluate((pre) => {
      const walker = document.createTreeWalker(pre, NodeFilter.SHOW_TEXT)
      while (walker.nextNode()) {
        const at = walker.currentNode.textContent!.indexOf('桜台プロジェクト')
        if (at < 0) continue
        const range = document.createRange()
        range.setStart(walker.currentNode, at)
        range.setEnd(walker.currentNode, at + 8)
        getSelection()!.removeAllRanges()
        getSelection()!.addRange(range)
        return
      }
      throw new Error('本文に見つからない')
    })
  await page.getByRole('button', { name: '選んだ文字を隠す' }).click()
  await expect(page.locator('pre').first()).toContainText('[指定語非公開]')
  // 候補者の情報を含みうるので、保存はしない
  expect(await page.evaluate(() => localStorage.getItem('rp_custom_keywords') ?? '[]')).toBe('[]')

  // タブを切り替えても残る
  await page.getByRole('button', { name: /^佐藤花子.*完了/ }).click()
  await page.getByRole('button', { name: /^山田太郎.*完了/ }).click()
  await expect(page.locator('pre').first()).toContainText('[指定語非公開]')

  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'ZIP出力' }).click(),
  ])
  const zip = await JSZip.loadAsync(readFileSync(await download.path()))
  const names = Object.keys(zip.files)
  expect(names.join()).not.toMatch(/山田|佐藤/)
  const first = await zip.file(names.find((n) => /^候補者A.*txt$/.test(n))!)!.async('string')
  expect(first).toContain('[指定語非公開]')
  expect(first).not.toContain('山田')
  expect(sent.filter((s) => /山田|佐藤|桜台/.test(s) && !/^(data|blob):/.test(s))).toEqual([])
})

test('Lite: 11件は受け付けず、件数を知らせる', async ({ page }) => {
  await page.goto('/')
  await page
    .locator('input[type="file"]')
    .setInputFiles(Array.from({ length: 11 }, (_, i) => file(`候補${i}`)))
  await expect(page.getByText('一度に10件まで選べます')).toBeVisible()
})

test('社名も伏せて紹介: 会社名を隠し、次回も同じ渡し先から始まる', async ({ page }) => {
  await page.goto('/')
  await page.getByText('社名も伏せて紹介').click()
  await page.locator('input[type="file"]').setInputFiles(file('山田太郎'))
  await expect(page.getByText('検出結果')).toBeVisible({ timeout: 15000 })
  await expect(page.locator('pre').first()).not.toContainText('サンプル商事')

  // 要確認を1件ずつ決める
  const review = page.getByRole('region', { name: '要確認' })
  await expect(review).toContainText('森田')
  await review.getByRole('button', { name: '残す' }).click()
  await expect(page.getByText(/要確認の\d+件は確認済み/)).toBeVisible()
  await expect(page.locator('pre').first()).toContainText('森田')

  await page.goto('/')
  await expect(page.getByRole('radio', { name: /社名も伏せて紹介/ })).toBeChecked()
})

test('携帯幅: 本文と一覧を切り替えられ、横にはみ出さない', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: /経歴書サンプル/ }).click()
  await expect(page.getByRole('button', { name: '次へ: 整える' })).toBeInViewport({
    timeout: 15000,
  })
  await expect(page.getByText('検出結果')).toBeHidden()
  await page.getByRole('button', { name: /^一覧/ }).click()
  await expect(page.getByText('検出結果')).toBeVisible()
  const over = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(over).toBeLessThanOrEqual(0)
})
