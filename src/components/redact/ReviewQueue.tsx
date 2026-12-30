'use client'

/**
 * 確度の低い検出だけを1件ずつ確認するカード。
 * 前後の文を見ながら「隠す・残す」を選ぶと次の1件へ進む。
 */
import type { AppDetection } from '@/lib/redact-engine'
import { excerptAround } from '@/lib/review'
import styles from './review.module.css'

export interface ReviewQueueProps {
  items: readonly AppDetection[]
  decidedIds: ReadonlySet<string>
  text: string
  onDecide: (id: string, hide: boolean) => void
  onLocate: (id: string) => void
  onRestart: () => void
}

export function ReviewQueue({
  items,
  decidedIds,
  text,
  onDecide,
  onLocate,
  onRestart,
}: ReviewQueueProps) {
  if (items.length === 0) return null
  const pending = items.filter((d) => !decidedIds.has(d.id))
  const current = pending[0]

  if (!current)
    return (
      <div className={styles.done} role="status">
        <span>要確認の{items.length}件は確認済みです</span>
        <button type="button" className={styles.link} onClick={onRestart}>
          見直す
        </button>
      </div>
    )

  const around = excerptAround(text, current.value)
  return (
    <section className={styles.card} aria-label="要確認">
      <div className={styles.head}>
        <strong className={styles.title}>要確認</strong>
        <span className={styles.count}>あと{pending.length}件</span>
      </div>
      <button
        type="button"
        className={styles.excerpt}
        onClick={() => onLocate(current.id)}
        title="本文の場所を表示"
      >
        {around.before}
        <mark className={styles.mark}>{current.value}</mark>
        {around.after}
      </button>
      <div className={styles.actions}>
        <button type="button" className={styles.hide} onClick={() => onDecide(current.id, true)}>
          隠す
        </button>
        <button type="button" className={styles.keep} onClick={() => onDecide(current.id, false)}>
          残す
        </button>
      </div>
    </section>
  )
}
