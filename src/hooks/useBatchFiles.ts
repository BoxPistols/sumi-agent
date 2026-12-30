import { useCallback, useRef, useState } from 'react'
import type { AppSettings, BatchFileEntry } from '@/lib/app-types'
import { buildBatchZip } from '@/lib/batch-export'
import { fileTimestamp } from '@/lib/export'
import { processFileEntry } from '@/lib/process-file-entry'
import { countStep } from '@/lib/usage'
import type { MaskConfig } from '@/lib/ui-config'

/**
 * 複数ファイル取り込みの状態と処理
 *
 * ファイルは 1 つずつ順番に解析する（AI の共用キーのレート制限に当たらないよう間隔も空ける）。
 * 各ファイルは AbortController を持ち、タブを閉じたりトップへ戻ったりしたら止める。
 */
export function useBatchFiles(settings: AppSettings, isLite: boolean) {
  const [batchFiles, setBatchFiles] = useState<BatchFileEntry[]>([])
  const [activeFileIdx, setActiveFileIdx] = useState(0)
  const nextCandidate = useRef(0)

  const patch = useCallback((id: string, updates: Partial<BatchFileEntry>) => {
    setBatchFiles((prev) => prev.map((f) => (f.id === id ? { ...f, ...updates } : f)))
  }, [])

  const handleBatchSubmit = useCallback(
    async (
      fileList: File[],
      maskConfig: MaskConfig,
      batchCustomKeywords: string[],
      /** 既に開いているファイルの数。0 なら新しく始め、1 以上なら後ろに追加する */
      openCount = 0,
    ) => {
      if (openCount === 0) nextCandidate.current = 0
      const entries: BatchFileEntry[] = fileList.map((file, i) => ({
        id: `bf_${Date.now()}_${i}`,
        candidateIndex: nextCandidate.current++,
        file,
        fileName: file.name,
        status: 'queued',
        progress: 0,
        stage: '',
        error: null,
        data: null,
        abortController: new AbortController(),
      }))
      setBatchFiles((prev) => (openCount === 0 ? entries : [...prev, ...entries]))
      if (openCount === 0) setActiveFileIdx(0)
      for (let i = 0; i < entries.length; i++) {
        const entry = entries[i]
        if (entry.abortController.signal.aborted) continue
        patch(entry.id, { status: 'processing', progress: 0 })
        try {
          const result = await processFileEntry(
            entry.file,
            maskConfig,
            settings,
            {
              onProgress: (pct) => patch(entry.id, { progress: pct }),
              onStage: (stage) => patch(entry.id, { stage }),
              signal: entry.abortController.signal,
              isLite,
            },
            batchCustomKeywords,
          )
          patch(entry.id, { status: 'done', data: result, progress: 100 })
          countStep('result')
        } catch (e) {
          if (e instanceof Error && e.name === 'AbortError') {
            patch(entry.id, { status: 'cancelled' })
          } else {
            patch(entry.id, {
              status: 'error',
              error: e instanceof Error ? e.message : undefined,
            })
          }
        }
        // Rate limit delay (AI を使わない Lite では待たない) between files
        if (i < entries.length - 1 && !isLite && settings?.aiDetect !== false)
          await new Promise((r) => setTimeout(r, 500))
      }
    },
    [settings, isLite, patch],
  )

  const handleBatchExport = useCallback(async () => {
    const zip = await buildBatchZip(batchFiles)
    const blob = await zip.generateAsync({ type: 'blob' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `redacted_batch_${fileTimestamp()}.zip`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(a.href)
    countStep('export')
  }, [batchFiles])

  return {
    batchFiles,
    setBatchFiles,
    activeFileIdx,
    setActiveFileIdx,
    handleBatchSubmit,
    handleBatchExport,
  }
}
