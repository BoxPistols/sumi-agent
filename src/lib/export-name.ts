/**
 * 書き出すファイルの名前
 *
 * 元のファイル名には「田中太郎_職務経歴書.pdf」のように氏名が入ることが多い。本文をマスクしても
 * 名前から分かってしまうため、元の名前は使わず「候補者A_職務経歴書_20261231」の形で作り直す。
 */
import type { AppDetection } from '@/lib/redact-engine'

/** 元の名前から引き継いでよい、書類の種類だけの言葉（先に書いたものを優先） */
const DOC_KINDS = [
  '職務経歴書',
  '履歴書',
  'スキルシート',
  '業務経歴書',
  '推薦書',
  '推薦状',
  'ポートフォリオ',
] as const

const DEFAULT_KIND = '経歴書'

/** 0 → A、25 → Z、26 → AA */
export function candidateLetter(index: number): string {
  let n = Math.max(0, Math.floor(index)) + 1
  let out = ''
  while (n > 0) {
    n--
    out = String.fromCharCode(65 + (n % 26)) + out
    n = Math.floor(n / 26)
  }
  return out
}

export function docKind(fileName: string): string {
  const name = fileName.normalize('NFKC')
  return DOC_KINDS.find((k) => name.includes(k)) ?? DEFAULT_KIND
}

export function anonymousBaseName(fileName: string, index = 0, date: Date = new Date()): string {
  const day = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`
  return `候補者${candidateLetter(index)}_${docKind(fileName)}_${day}`
}

/** 保存できない文字を除く。空になったら null */
export function cleanBaseName(input: string): string | null {
  const name = input
    .normalize('NFKC')

    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, '')
    .replace(/^[.\s]+|[.\s]+$/g, '')
    .slice(0, 100)
  return name || null
}

const squash = (s: string) => s.normalize('NFKC').replace(/[\s_\-・.]/g, '')

/** 検出済みの氏名のうち、text に含まれるもの（姓だけ・名だけの一致も含む） */
export function findNamesIn(
  text: string,
  detections: readonly Pick<AppDetection, 'category' | 'value'>[],
): string[] {
  const target = squash(text)
  const hits = new Set<string>()
  for (const d of detections) {
    if (d.category !== 'name') continue
    const parts = [d.value, ...d.value.split(/[\s\u3000・]+/)]
    for (const part of parts) {
      const key = squash(part)
      if (key.length >= 2 && target.includes(key)) {
        hits.add(part.trim())
        break
      }
    }
  }
  return [...hits]
}

/** シート名に氏名が入っていれば「シート1」に置き換える（伏せ字の [ ] はシート名に使えない） */
export function safeSheetName(
  name: string,
  index: number,
  detections: readonly Pick<AppDetection, 'category' | 'value'>[],
): string {
  return findNamesIn(name, detections).length > 0 ? `シート${index + 1}` : name
}
