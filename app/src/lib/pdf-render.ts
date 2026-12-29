import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import type { PDFPageProxy } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { PDFDocument } from 'pdf-lib'
import { canvasBlob, createCanvas } from './images'
import { checkAbort, imageExtension, nextFrame, outputName, parsePageRange } from './types'
import type { OutputFile, PageItem, Progress, Settings } from './types'
GlobalWorkerOptions.workerSrc = workerUrl

async function open(file: File) {
  const assets = new URL(import.meta.env.BASE_URL + 'pdfjs/', window.location.origin).href
  const task = getDocument({ data: new Uint8Array(await file.arrayBuffer()), enableXfa: false, useSystemFonts: true, cMapUrl: assets + 'cmaps/', standardFontDataUrl: assets + 'standard_fonts/', wasmUrl: assets + 'wasm/', iccUrl: assets + 'iccs/' })
  try { return { pdf: await task.promise, destroy: () => task.destroy() } }
  catch { await task.destroy().catch(() => {}); throw new Error('Could not render the PDF. It may be damaged or password-protected.') }
}
async function renderPage(page: PDFPageProxy, requestedScale: number) {
  const natural = page.getViewport({ scale: 1 })
  const scale = Math.min(requestedScale, Math.sqrt(16_000_000 / (natural.width * natural.height)), 12000 / Math.max(natural.width, natural.height))
  const viewport = page.getViewport({ scale })
  const { canvas, context } = createCanvas(Math.max(1, Math.ceil(viewport.width)), Math.max(1, Math.ceil(viewport.height)))
  await page.render({ canvas, canvasContext: context, viewport, background: '#ffffff' }).promise
  return canvas
}
export async function pdfPreviews(file: File, callback: (pages: PageItem[]) => void, signal: AbortSignal) {
  const { pdf, destroy } = await open(file)
  try {
    checkAbort(signal)
    const pages = Array.from({ length: pdf.numPages }, (_, i) => ({ number: i + 1, rotation: 0 } as PageItem))
    callback(pages)
    // Render a bounded set of low-resolution thumbnails; remaining pages stay manageable.
    for (let i = 0; i < Math.min(pages.length, 60); i++) {
      checkAbort(signal)
      const page = await pdf.getPage(i + 1)
      const view = page.getViewport({ scale: 1 })
      const canvas = await renderPage(page, Math.min(.6, 200 / Math.max(view.width, view.height)))
      pages[i] = { ...pages[i], preview: canvas.toDataURL('image/jpeg', .7) }
      canvas.width = canvas.height = 0; page.cleanup()
      callback([...pages]); await nextFrame()
    }
  } finally { await destroy() }
}
export async function renderPdfOperation(id: 'pdf-to-image' | 'compress-pdf', file: File, settings: Settings, progress: Progress, signal: AbortSignal): Promise<OutputFile[]> {
  const { pdf, destroy } = await open(file)
  const results: OutputFile[] = []
  const out = id === 'compress-pdf' ? await PDFDocument.create() : null
  try {
    const indices = id === 'compress-pdf' ? parsePageRange('', pdf.numPages) : parsePageRange(settings.range, pdf.numPages)
    for (const [i, index] of indices.entries()) {
      checkAbort(signal); progress(i, indices.length, 'Rendering page ' + (index + 1))
      const page = await pdf.getPage(index + 1)
      const natural = page.getViewport({ scale: 1 })
      const canvas = await renderPage(page, settings.dpi / 72)
      if (out) {
        const jpeg = await canvasBlob(canvas, 'image/jpeg', settings.quality)
        const embedded = await out.embedJpg(await jpeg.arrayBuffer())
        const target = out.addPage([natural.width, natural.height])
        target.drawImage(embedded, { x: 0, y: 0, width: natural.width, height: natural.height })
      } else {
        results.push({ name: outputName(file.name, '-page-' + (index + 1), imageExtension(settings.format)), blob: await canvasBlob(canvas, settings.format, settings.quality) })
      }
      canvas.width = canvas.height = 0; page.cleanup()
      progress(i + 1, indices.length, 'Page ' + (index + 1) + ' ready'); await nextFrame()
    }
    if (out) {
      const blob = new Blob([new Uint8Array(await out.save()).buffer], { type: 'application/pdf' })
      return blob.size < file.size ? [{ name: outputName(file.name, '-compressed', 'pdf'), blob, note: 'Image-based PDF. Text selection, links, forms and signatures are not preserved.' }] : [{ name: file.name, blob: file, note: 'Original kept: rasterising at these settings did not reduce file size.' }]
    }
    return results
  } finally { await destroy() }
}
