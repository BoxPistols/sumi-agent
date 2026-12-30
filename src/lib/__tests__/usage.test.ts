import { beforeEach, describe, expect, it, vi } from 'vitest'

const { inject, pageview } = vi.hoisted(() => ({ inject: vi.fn(), pageview: vi.fn() }))
vi.mock('@vercel/analytics', () => ({ inject, pageview }))

import { countStep, isReturning, localDay, startUsage, stripUrl } from '../usage'

const KEY = 'rp_last_used'
const paths = () => pageview.mock.calls.map(([p]) => p.path)

beforeEach(() => {
  inject.mockClear()
  pageview.mockClear()
  const m = new Map<string, string>()
  vi.stubGlobal('localStorage', {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  })
})

describe('利用回数の計測', () => {
  it('同じ日は再訪に数えない', () => {
    expect(isReturning(null, '2026-12-31')).toBe(false)
    expect(isReturning('2026-12-31', '2026-12-31')).toBe(false)
    expect(isReturning('2026-12-30', '2026-12-31')).toBe(true)
    expect(localDay(new Date(2026, 0, 5))).toBe('2026-01-05')
  })

  it('初めての利用では再訪を送らない', () => {
    startUsage()
    countStep('result')
    countStep('export')
    expect(paths()).toEqual(['/', '/step/result', '/step/export'])
  })

  it('別の日に書き出しまで終えたら継続利用として数える', () => {
    localStorage.setItem(KEY, '2000-01-01')
    startUsage()
    countStep('export')
    expect(paths()).toEqual(['/', '/step/return-visit', '/step/export', '/step/return-export'])
  })

  it('見本を開いて書き出しても、使った日にも書き出しにも数えない', () => {
    startUsage()
    countStep('sample')
    countStep('export')
    expect(paths()).toEqual(['/', '/step/sample'])
    expect(localStorage.getItem(KEY)).toBeNull()
    countStep('result')
    countStep('export')
    expect(paths().slice(2)).toEqual(['/step/result', '/step/export'])
  })

  it('URL の検索条件と # 以降を送らない', () => {
    startUsage()
    const { beforeSend } = inject.mock.calls[0][0]
    expect(beforeSend({ type: 'pageview', url: 'https://x.test/?q=山田太郎#a' }).url).toBe(
      'https://x.test/',
    )
    expect(stripUrl('https://x.test/step/export')).toBe('https://x.test/step/export')
  })

  it('送るのは決まった段階名だけ', () => {
    startUsage()
    countStep('export')
    for (const [arg] of pageview.mock.calls) {
      expect(Object.keys(arg).sort()).toEqual(['path', 'route'])
      expect(arg.path).toMatch(/^\/(step\/[a-z-]+)?$/)
    }
  })
})
