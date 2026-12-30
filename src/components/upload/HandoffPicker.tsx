'use client'

/** 渡し先を選ぶ。選んだ相手に合わせて、隠す項目（MASK_PRESETS）が決まる */
import { MASK_PRESETS, type MaskPreset } from '@/lib/ui-config'
import styles from './HandoffPicker.module.css'

const ICONS: Record<MaskPreset['id'], string> = {
  basic:
    'M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8M23 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8',
  std: 'M3 21h18M5 21V5a2 2 0 012-2h6a2 2 0 012 2v16M15 9h3a2 2 0 012 2v10M8 7h4M8 11h4M8 15h4',
  strict:
    'M17.9 17.9A10 10 0 0112 20c-7 0-11-8-11-8a18 18 0 015.1-5.9M9.9 4.2A9 9 0 0112 4c7 0 11 8 11 8a18 18 0 01-2.2 3.2M14.1 14.1a3 3 0 11-4.2-4.2M1 1l22 22',
}

export interface HandoffPickerProps {
  /** 項目を個別に変えて、どの選択肢とも一致しないときは null */
  value: MaskPreset['id'] | null
  onChange: (preset: MaskPreset) => void
}

export function HandoffPicker({ value, onChange }: HandoffPickerProps) {
  return (
    <fieldset className={styles.group} data-intro="mask-presets">
      <legend className={styles.legend}>だれに渡しますか</legend>
      <div className={styles.options}>
        {MASK_PRESETS.map((p) => (
          <label key={p.id} className={styles.option} data-active={value === p.id}>
            <input
              type="radio"
              name="rp-handoff"
              value={p.id}
              checked={value === p.id}
              onChange={() => onChange(p)}
              className={styles.input}
            />
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className={styles.icon}
            >
              <path d={ICONS[p.id]} />
            </svg>
            <span className={styles.body}>
              <span className={styles.label}>{p.label}</span>
              <span className={styles.desc}>{p.desc}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
