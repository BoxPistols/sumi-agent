/** 確認画面の「要確認」と、本文の選択から隠す文字を決める処理 */
import { PH_RE, type AppDetection } from '@/lib/redact-engine'

/** これより確度の低い検出は、人が確かめてから隠す */
export const REVIEW_CONFIDENCE = 0.9

export function needsReview(d: Pick<AppDetection, 'confidence'>): boolean {
  return !!d.confidence && d.confidence < REVIEW_CONFIDENCE
}

export function pendingReviewCount(
  detections: readonly Pick<AppDetection, 'id' | 'confidence'>[],
  decidedIds: ReadonlySet<string>,
): number {
  return detections.filter((d) => needsReview(d) && !decidedIds.has(d.id)).length
}

const flat = (s: string) => s.replace(/\s+/g, ' ')

export function excerptAround(
  text: string,
  value: string,
  span = 24,
): { before: string; after: string } {
  const at = text.indexOf(value)
  if (at < 0) return { before: '', after: '' }
  const end = at + value.length
  return {
    before: (at > span ? '…' : '') + flat(text.slice(Math.max(0, at - span), at)),
    after: flat(text.slice(end, end + span)) + (end + span < text.length ? '…' : ''),
  }
}

export type SelectionCheck =
  | { kind: 'empty' }
  | { kind: 'invalid'; reason: string }
  | { kind: 'ok'; value: string }

export function checkSelection(selected: string, text: string): SelectionCheck {
  const value = selected.trim()
  if (!value) return { kind: 'empty' }
  if (value.length < 2) return { kind: 'invalid', reason: '2文字以上を選んでください' }
  if (new RegExp(PH_RE.source).test(value))
    return { kind: 'invalid', reason: 'すでに隠した部分を含まずに選んでください' }
  if (value.includes('\n')) return { kind: 'invalid', reason: '1行ずつ選んでください' }
  if (value.length > 80) return { kind: 'invalid', reason: '80文字以内で選んでください' }
  if (!text.includes(value))
    return { kind: 'invalid', reason: '本文にない文字です。選び直してください' }
  return { kind: 'ok', value }
}
