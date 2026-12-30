import { describe, expect, it } from 'vitest'
import {
  anonymousBaseName,
  candidateLetter,
  cleanBaseName,
  docKind,
  findNamesIn,
  safeSheetName,
} from '../export-name'
import { generateExport, type ExportFormat } from '../export'

const day = new Date(2026, 11, 31)
const names = [
  { category: 'name', value: '田中 太郎' },
  { category: 'contact', value: 'taro@example.com' },
]

describe('anonymousBaseName', () => {
  it('元の名前からは書類の種類だけを引き継ぐ', () => {
    expect(anonymousBaseName('田中太郎_職務経歴書.pdf', 0, day)).toBe('候補者A_職務経歴書_20261231')
    expect(anonymousBaseName('履歴書（佐藤）.xlsx', 1, day)).toBe('候補者B_履歴書_20261231')
    expect(anonymousBaseName('Taro_Tanaka_CV.pdf', 2, day)).toBe('候補者C_経歴書_20261231')
  })

  it('macOS の濁点が分かれた名前でも種類を読める', () => {
    expect(docKind('田中_スキルシート.pdf'.normalize('NFD'))).toBe('スキルシート')
  })

  it('27人目からは2文字になる', () => {
    expect([0, 25, 26, 27].map(candidateLetter)).toEqual(['A', 'Z', 'AA', 'AB'])
  })
})

describe('全形式の書き出し', () => {
  it.each<ExportFormat>(['txt', 'md', 'csv', 'xlsx', 'pdf', 'docx'])(
    '%s の名前と中身に元の氏名が出ない',
    (fmt) => {
      const ex = generateExport(
        '氏名：[氏名非公開]\n経験：10年',
        fmt,
        anonymousBaseName('田中太郎_職務経歴書.pdf', 0, day),
        { fileName: '田中太郎_職務経歴書.pdf', maskCount: 1 },
      )
      expect(ex.name).toMatch(/^候補者A_職務経歴書_20261231\./)
      expect(ex.data ?? '').not.toContain('田中')
      if (ex.isPrintPdf) expect(ex.data).toContain('<title>候補者A_職務経歴書_20261231</title>')
    },
  )
})

describe('findNamesIn', () => {
  it('空白の有無や、姓だけの一致も見つける', () => {
    expect(findNamesIn('田中太郎_職務経歴書', names)).toEqual(['田中 太郎'])
    expect(findNamesIn('田中様_推薦', names)).toEqual(['田中'])
    expect(findNamesIn('候補者A_職務経歴書', names)).toEqual([])
  })
})

describe('safeSheetName', () => {
  it('氏名の入ったシート名だけ置き換える', () => {
    expect(safeSheetName('田中太郎', 0, names)).toBe('シート1')
    expect(safeSheetName('職務経歴', 1, names)).toBe('職務経歴')
  })
})

describe('cleanBaseName', () => {
  it('使えない文字を除き、空なら null を返す', () => {
    expect(cleanBaseName(' 候補者A/推薦:用?. ')).toBe('候補者A推薦用')
    expect(cleanBaseName(' ../ ')).toBeNull()
  })
})
