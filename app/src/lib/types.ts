export type OutputFile = { name: string; blob: Blob; note?: string }
export type Progress = (completed: number, total: number, message: string) => void
export type PageItem = { number: number; rotation: number; preview?: string }
export type ImageFormat = 'image/jpeg' | 'image/png' | 'image/webp'
export type ImageDimensions = { width: number; height: number }
export type CropRegion = ImageDimensions & { x: number; y: number }
export type Settings = {
  range: string; splitMode: 'extract' | 'individual'; dpi: number; quality: number;
  format: ImageFormat; width: number; height: number; keepAspect: boolean;
  pages: PageItem[]; confirmRaster: boolean; crop: CropRegion | null;
}
export const defaultSettings: Settings = {
  range: '', splitMode: 'extract', dpi: 120, quality: .72, format: 'image/jpeg',
  width: 1200, height: 1200, keepAspect: true, pages: [], confirmRaster: false, crop: null,
}
export const outputName = (name: string, suffix: string, extension: string) => name.replace(/\.[^.]+$/, '') + suffix + '.' + extension
export const imageExtension = (format: ImageFormat) => format === 'image/jpeg' ? 'jpg' : format === 'image/png' ? 'png' : 'webp'
export const formatSize = (bytes: number) => bytes >= 1e6 ? (bytes / 1e6).toFixed(2) + ' MB' : bytes >= 1000 ? (bytes / 1000).toFixed(1) + ' KB' : bytes + ' B'
export function checkAbort(signal?: AbortSignal) { if (signal?.aborted) throw new DOMException('Processing cancelled', 'AbortError') }
export function nextFrame() { return new Promise<void>(resolve => setTimeout(resolve, 0)) }
export function parsePageRange(range: string, total: number): number[] {
  if (!Number.isSafeInteger(total) || total < 1) throw new Error('This PDF contains no pages.')
  if (!range.trim()) return Array.from({ length: total }, (_, i) => i)
  const result: number[] = []
  for (const part of range.split(',')) {
    const match = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/)
    if (!match) throw new Error('Enter page numbers such as 1, 3-5.')
    const start = Number(match[1]); const end = Number(match[2] ?? match[1])
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 1 || end < start || end > total) throw new Error('Page range must be within 1–' + total + '.')
    for (let p = start; p <= end; p++) if (!result.includes(p - 1)) result.push(p - 1)
  }
  return result
}
