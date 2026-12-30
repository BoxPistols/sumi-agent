/**
 * 複数ファイル取り込みの一括書き出し
 *
 * 解析が終わったファイルごとにマスク済みテキスト（.txt）と印刷用 HTML（.html）を入れ、
 * 一覧を batch_summary.csv にまとめた ZIP を作る。元のファイル名には氏名が入ることが多いので、
 * ZIP の中では「候補者A_…」に置き換える（A・B・C は取り込んだ順）。
 */
import type JSZip from 'jszip'
import type { BatchFileEntry } from '@/lib/app-types'
import { anonymousBaseName } from '@/lib/export-name'
import { applyRedaction } from '@/lib/redact-engine'
import { generatePDFHTML } from '@/lib/resume-html'

type DoneEntry = BatchFileEntry & { data: NonNullable<BatchFileEntry['data']> }

function isDone(f: BatchFileEntry): f is DoneEntry {
  return f.status === 'done' && !!f.data
}

/** Excel で文字化けしないよう BOM 付きにする */
export function buildBatchSummaryCsv(files: BatchFileEntry[]): string {
  const header = 'ファイル名,形式,検出数,マスク数,処理時間(ms)\n'
  const rows = files
    .flatMap((f) => {
      if (!isDone(f)) return []
      const d = f.data
      return `${anonymousBaseName(d.file_name, f.candidateIndex)},${d.file_format},${d.stats.total},${d.detections.filter((x) => x.enabled).length},${d.analysis_ms}`
    })
    .join('\n')
  return '\uFEFF' + header + rows
}

export async function buildBatchZip(files: BatchFileEntry[]): Promise<JSZip> {
  const JSZipCtor = (await import('jszip')).default
  const zip = new JSZipCtor()
  for (const f of files) {
    if (!isDone(f)) continue
    const redacted = applyRedaction(
      f.data.fullText || f.data.text_preview,
      f.data.detections.filter((d) => d.enabled),
      f.data.maskOpts,
    )
    const base = anonymousBaseName(f.data.file_name, f.candidateIndex)
    zip.file(`${base}.txt`, redacted)
    zip.file(`${base}.html`, generatePDFHTML(redacted, 'gothic'))
  }
  zip.file('batch_summary.csv', buildBatchSummaryCsv(files))
  return zip
}
