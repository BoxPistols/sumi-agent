import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const RESUME = path.resolve('test-data/mock-resumes/01_職務経歴書_ITエンジニア.txt')

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('rp_onboarding_done', '1')
    localStorage.setItem('rp_visited', '1')
  })
})

test('Lite: 氏名入りのファイルを匿名の名前で書き出し、書類の内容を外部へ送らない', async ({
  page,
}) => {
  const text = readFileSync(RESUME, 'utf8')
  const name = text.match(/氏名[：:\s]*([^\s（(]+)/)?.[1]
  expect(name, 'テスト用の経歴書に氏名がある').toBeTruthy()

  // 計測を含むすべての送信を記録する
  const sent: string[] = []
  page.on('request', (r) => sent.push(decodeURIComponent(r.url()) + (r.postData() ?? '')))

  await page.goto('/')
  await page.locator('input[type="file"]').setInputFiles({
    name: `${name}_職務経歴書.txt`,
    mimeType: 'text/plain',
    buffer: Buffer.from(text),
  })
  await expect(page.getByText('検出結果')).toBeVisible({ timeout: 15000 })
  await page.getByRole('button', { name: '次へ: 整える' }).click()
  await page.getByRole('button', { name: '次へ: 書き出す' }).click()

  const dialog = page.getByRole('dialog')
  const field = dialog.getByLabel('ファイル名:')
  await expect(field).toHaveValue(/^候補者A_職務経歴書_\d{8}$/)

  await dialog.getByRole('button', { name: 'その他の形式' }).click()
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    dialog.getByRole('button', { name: 'Text で保存' }).click(),
  ])
  expect(download.suggestedFilename()).toMatch(/^候補者A_職務経歴書_\d{8}\.txt$/)

  await expect(dialog.getByRole('button', { name: '次の候補者を取り込む' })).toBeVisible()

  // 氏名を書き足すと知らせる
  await field.fill(`${name}様_推薦`)
  await expect(dialog.getByRole('alert')).toContainText('ファイル名に残っています')

  // data: はブラウザ内で作るダウンロードなので除く
  const outside = sent.filter((s) => !s.startsWith('data:') && !s.startsWith('blob:'))
  expect(outside.filter((s) => s.includes(name!))).toEqual([])
})
