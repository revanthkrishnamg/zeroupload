import { checkAbort } from './types'
import type { OutputFile, Progress, Settings } from './types'
import type { ToolId } from './tools'

function workerOperation(id: ToolId, files: File[], settings: Settings, progress: Progress, signal: AbortSignal): Promise<OutputFile[]> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(new DOMException('Processing cancelled', 'AbortError')); return }
    const worker = new Worker(new URL('./pdf.worker.ts', import.meta.url), { type: 'module' })
    const cleanup = () => { worker.terminate(); signal.removeEventListener('abort', abort) }
    const abort = () => { cleanup(); reject(new DOMException('Processing cancelled', 'AbortError')) }
    signal.addEventListener('abort', abort, { once: true })
    worker.onerror = () => { cleanup(); reject(new Error('The PDF worker failed to start or complete.')) }
    worker.onmessage = ({ data }) => {
      if (data.type === 'progress') progress(data.done, data.total, data.message)
      else if (data.type === 'complete') { cleanup(); resolve(data.output) }
      else if (data.type === 'error') { cleanup(); reject(new Error(data.message)) }
    }
    worker.postMessage({ id, files, settings: { ...settings, pages: settings.pages.map(({ number, rotation }) => ({ number, rotation })) } })
  })
}
export async function processFiles(id: ToolId, files: File[], settings: Settings, progress: Progress, signal: AbortSignal): Promise<OutputFile[]> {
  checkAbort(signal)
  if (id === 'merge-pdf' || id === 'split-pdf' || id === 'organise-pdf') return workerOperation(id, files, settings, progress, signal)
  if (id === 'compress-pdf' || id === 'pdf-to-image') {
    if (id === 'compress-pdf' && !settings.confirmRaster) throw new Error('Confirm the image-based PDF conversion first.')
    const { renderPdfOperation } = await import('./pdf-render')
    return renderPdfOperation(id, files[0], settings, progress, signal)
  }
  const { imageOperation, imagesToPdf } = await import('./images')
  return id === 'image-to-pdf' ? imagesToPdf(files, progress, signal) : imageOperation(id, files, settings, progress, signal)
}
