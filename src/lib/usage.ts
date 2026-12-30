/**
 * 利用回数の計測（Vercel Web Analytics）
 *
 * 送るのは下の決まった段階名だけ。入力内容・ファイル名・件数は引数として受け取らないので送れない。
 * 無料プランでは独自イベントを使えないため、段階を仮のページ（/step/…）の表示として数える。
 */
import { inject, pageview } from '@vercel/analytics'

export type UsageStep =
  | 'sample' // 見本を開いた
  | 'result' // 自分の入力で結果が出た
  | 'export' // 書き出し・コピーまで終えた
  | 'return-visit' // 前回とは別の日に開いた
  | 'return-export' // 別の日に再び使い、書き出しまで終えた
  | 'link-github'
  | 'link-article'
  | 'link-author'
  | 'link-sister' // もう一方のツール

const LAST_USED_KEY = 'rp_last_used'

let returning = false
/** 見本を開いている間の書き出しは、実際の利用として数えない */
let sampleOpen = false

/** その人の時計での日付（YYYY-MM-DD） */
export function localDay(d: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** 前に使った日があり、それが今日でなければ再訪 */
export function isReturning(lastUsed: string | null, today: string): boolean {
  return !!lastUsed && lastUsed !== today
}

function send(path: string): void {
  try {
    pageview({ route: path, path })
  } catch {
    // 計測できなくても本来の操作は続ける
  }
}

/** URL の検索条件や # 以降に入力内容が混ざっても送らない */
export function stripUrl(url: string): string {
  return url.split(/[?#]/)[0]
}

/** 起動時に1回だけ呼ぶ */
export function startUsage(): void {
  inject({
    disableAutoTrack: true,
    beforeSend: (event) => ({ ...event, url: stripUrl(event.url) }),
  })
  send('/')
  try {
    returning = isReturning(localStorage.getItem(LAST_USED_KEY), localDay())
  } catch {
    returning = false
  }
  if (returning) send('/step/return-visit')
}

/** 結果や書き出しまで進んだ日だけを「使った日」として残す */
export function countStep(step: UsageStep): void {
  if (step === 'export' && sampleOpen) return
  if (step === 'sample') sampleOpen = true
  if (step === 'result') sampleOpen = false
  send(`/step/${step}`)
  if (step !== 'result' && step !== 'export') return
  if (step === 'export' && returning) send('/step/return-export')
  try {
    localStorage.setItem(LAST_USED_KEY, localDay())
  } catch {
    // 記録できない環境では、次回も初めての利用として数える
  }
}
