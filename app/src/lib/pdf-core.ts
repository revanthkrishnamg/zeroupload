import { PDFDocument, degrees } from 'pdf-lib'
import { parsePageRange } from './types'
import type { PageItem } from './types'

export async function loadPdf(data: ArrayBuffer | Uint8Array) {
  try { return await PDFDocument.load(data, { updateMetadata: false }) }
  catch { throw new Error('Could not open the PDF. It may be damaged or password-protected.') }
}
export async function mergeDocuments(contents: ArrayBuffer[], onPage?: (done: number, total: number) => void) {
  const result = await PDFDocument.create()
  for (let i = 0; i < contents.length; i++) {
    const source = await loadPdf(contents[i])
    const pages = await result.copyPages(source, source.getPageIndices())
    pages.forEach(page => result.addPage(page))
    onPage?.(i + 1, contents.length)
  }
  return result.save()
}
export async function extractDocument(content: ArrayBuffer, range: string, individual: boolean) {
  const source = await loadPdf(content)
  const indices = parsePageRange(range, source.getPageCount())
  const groups = individual ? indices.map(i => [i]) : [indices]
  const result: { bytes: Uint8Array; page: number }[] = []
  for (const group of groups) {
    const out = await PDFDocument.create()
    const pages = await out.copyPages(source, group)
    pages.forEach(p => out.addPage(p))
    result.push({ bytes: await out.save(), page: group[0] + 1 })
  }
  return result
}
export async function organiseDocument(content: ArrayBuffer, order: PageItem[]) {
  const source = await loadPdf(content)
  if (!order.length) throw new Error('Keep at least one page.')
  const out = await PDFDocument.create()
  const pages = await out.copyPages(source, order.map(p => p.number - 1))
  pages.forEach((page, index) => {
    page.setRotation(degrees((page.getRotation().angle + order[index].rotation + 360) % 360))
    out.addPage(page)
  })
  return out.save()
}
