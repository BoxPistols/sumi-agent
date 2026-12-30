'use client'

/** 本文で選んだ文字を隠すための帯。選択がないときは使い方を1行で示す */
import { useEffect, useState, type RefObject } from 'react'
import { checkSelection } from '@/lib/review'
import styles from './review.module.css'

export interface SelectionBarProps {
  /** 選択を受け付ける範囲（本文） */
  target: RefObject<HTMLElement | null>
  text: string
  onHide: (value: string) => void
}

export function SelectionBar({ target, text, onHide }: SelectionBarProps) {
  const [selected, setSelected] = useState('')

  useEffect(() => {
    const read = () => {
      const sel = window.getSelection()
      const root = target.current
      if (!sel || !root || sel.isCollapsed || !sel.rangeCount) return setSelected('')
      const inside = root.contains(sel.anchorNode) && root.contains(sel.focusNode)
      setSelected(inside ? sel.toString() : '')
    }
    document.addEventListener('selectionchange', read)
    return () => document.removeEventListener('selectionchange', read)
  }, [target])

  const result = checkSelection(selected, text)
  if (result.kind === 'empty')
    return <div className={styles.bar}>見落としがあれば、本文の文字を選ぶと隠せます</div>
  if (result.kind === 'invalid')
    return (
      <div className={styles.bar} role="status">
        {result.reason}
      </div>
    )
  return (
    <div className={styles.bar}>
      <span className={styles.barValue}>{result.value}</span>
      <button
        type="button"
        className={styles.hide}
        // 押した瞬間に選択が外れないようにする
        onPointerDown={(e) => e.preventDefault()}
        onClick={() => {
          onHide(result.value)
          window.getSelection()?.removeAllRanges()
        }}
      >
        選んだ文字を隠す
      </button>
    </div>
  )
}
