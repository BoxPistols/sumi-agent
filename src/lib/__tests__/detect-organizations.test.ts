import { describe, expect, it } from 'vitest'
import { detectOrganizations } from '../detect-organizations'
import { applyRedaction } from '../redact-engine'

const values = (t: string) => detectOrganizations(t).map((d) => d.value)

describe('detectOrganizations', () => {
  it.each([
    ['株式会社テックフロンティア（2020年4月 - 現在）', '株式会社テックフロンティア'],
    ['2015年4月 株式会社デジタルクリエイト入社', '株式会社デジタルクリエイト'],
    ['2015年4月田中工業株式会社 入社', '田中工業株式会社'],
    ['株式会社あおぞら商事に入社しました', '株式会社あおぞら商事'],
    ['（株）サンプルに常駐', '（株）サンプル'],
    ['取引先: 三井住友銀行', '三井住友銀行'],
    ['医療法人社団みなと会 中央クリニック', '医療法人社団みなと会'],
    ['Senior PM at Example Systems Inc. since 2019', 'Example Systems Inc.'],
  ])('%s', (text, expected) => {
    expect(values(text)).toContain(expected)
  })

  it('「株式会社」を付けずに書かれた同じ会社も隠す', () => {
    const text = '株式会社サンプル商事に入社。\nサンプル商事では営業を担当。'
    const out = applyRedaction(text, detectOrganizations(text))
    expect(out).toBe('[組織名非公開]に入社。\n[組織名非公開]では営業を担当。')
  })

  it('会社名ではない普通の文は対象にしない', () => {
    expect(values('大学病院の営業を担当し、株式会社として登記した顧客を支援')).toEqual([])
    expect(values('地方銀行と総合病院を中心に新規開拓')).toEqual([])
  })
})
