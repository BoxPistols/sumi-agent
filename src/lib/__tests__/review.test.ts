import { describe, expect, it } from 'vitest'
import { checkSelection, excerptAround, pendingReviewCount } from '../review'

describe('pendingReviewCount', () => {
  it('確度の低い検出のうち、まだ決めていないものだけを数える', () => {
    const dets = [
      { id: 'a', confidence: 0.75 },
      { id: 'b', confidence: 0.88 },
      { id: 'c', confidence: 0.95 },
    ]
    expect(pendingReviewCount(dets, new Set())).toBe(2)
    expect(pendingReviewCount(dets, new Set(['a']))).toBe(1)
  })
})

describe('checkSelection', () => {
  const text = '担当した案件は桜台プロジェクトです。\n次の行'
  it('本文にある文字だけを隠せる', () => {
    expect(checkSelection(' 桜台プロジェクト ', text)).toEqual({
      kind: 'ok',
      value: '桜台プロジェクト',
    })
    expect(checkSelection('', text).kind).toBe('empty')
  })
  it.each([
    '桜',
    '[氏名非公開]さん',
    '案件は桜台プロジェクトです。\n次',
    '別の文字',
    'あ'.repeat(81),
  ])('%s は理由を添えて断る', (v) =>
    expect(checkSelection(v, text)).toMatchObject({ kind: 'invalid' }),
  )
})

describe('excerptAround', () => {
  it('前後の文を1行にして返す', () => {
    expect(excerptAround('上司：\n森田\n（部長）', '森田', 10)).toEqual({
      before: '上司： ',
      after: ' （部長）',
    })
  })
})
