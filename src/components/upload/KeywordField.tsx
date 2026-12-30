'use client'

/** 会社ごとに「必ず隠す言葉」を登録する。登録した言葉はこのブラウザにだけ保存される */
import { useState } from 'react'
import styles from './KeywordField.module.css'

export interface KeywordFieldProps {
  keywords: string[]
  onChange: (keywords: string[]) => void
}

export function KeywordField({ keywords, onChange }: KeywordFieldProps) {
  const [input, setInput] = useState('')
  const value = input.trim()
  const tooShort = value.length === 1

  const add = () => {
    if (value.length < 2) return
    if (!keywords.includes(value)) onChange([...keywords, value])
    setInput('')
  }

  return (
    <details className={styles.box} data-intro="custom-keywords" open={keywords.length > 0}>
      <summary className={styles.summary}>
        必ず隠す言葉
        <span className={styles.count}>
          {keywords.length > 0 ? `${keywords.length}件` : '任意'}
        </span>
      </summary>
      <p className={styles.desc}>
        社内の案件名や略称など、毎回隠したい言葉を登録します。このブラウザにだけ保存するので、候補者の氏名は登録しないでください。
      </p>
      <div className={styles.row}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !e.nativeEvent.isComposing) {
              e.preventDefault()
              add()
            }
          }}
          placeholder="例: 新規事業プロジェクト"
          aria-label="必ず隠す言葉"
          aria-describedby="rp-keyword-hint"
          className={styles.input}
        />
        <button type="button" onClick={add} disabled={value.length < 2} className={styles.add}>
          追加
        </button>
      </div>
      <p id="rp-keyword-hint" className={styles.hint}>
        {tooShort
          ? '2文字以上で入力してください'
          : '⌘+Enter（WindowsはCtrl+Enter）でも追加できます。Enterだけでは追加しません（漢字変換の確定に使うため）'}
      </p>
      {keywords.length > 0 && (
        <ul className={styles.tags}>
          {keywords.map((kw) => (
            <li key={kw} className={styles.tag}>
              <span>{kw}</span>
              <button
                type="button"
                onClick={() => onChange(keywords.filter((k) => k !== kw))}
                aria-label={`${kw}を削除`}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
    </details>
  )
}
