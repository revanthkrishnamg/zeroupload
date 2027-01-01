import { PDFDocument } from 'pdf-lib'
import { checkAbort, imageExtension, nextFrame, outputName } from './types'
import { cropRegionError } from './crop'
import type { ImageFormat, Settings, Progress, OutputFile } from './types'

const MAX_PIXELS = 32_000_000
export function canvasBlob(canvas: HTMLCanvasElement, type: ImageFormat, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => canvas.toBlob(blob => {
    if (!blob || blob.type !== type) reject(new Error('This browser cannot encode the selected image format.'))
    else resolve(blob)
  }, type, quality))
}
export async function decodeImage(file: File) {
  try {
    const bitmap = await createImageBitmap(file)
    return { image: bitmap as CanvasImageSource, width: bitmap.width, height: bitmap.height, close: () => bitmap.close() }
  } catch {
    const url = URL.createObjectURL(file)
    const image = new Image()
    try { image.src = url; await image.decode(); return { image: image as CanvasImageSource, width: image.naturalWidth, height: image.naturalHeight, close: () => URL.revokeObjectURL(url) } }
    catch { URL.revokeObjectURL(url); throw new Error('Could not decode ' + file.name + '.') }
  }
}
export function createCanvas(width: number, height: number) {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1 || width * height > MAX_PIXELS || width > 16384 || height > 16384) throw new Error('Image dimensions exceed the safe processing limit (32 megapixels).')
  const canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas is not available in this browser.')
  return { canvas, context }
}
export async function imageOperation(id: string, files: File[], settings: Settings, progress: Progress, signal: AbortSignal): Promise<OutputFile[]> {
  const results: OutputFile[] = []
  for (const [index, file] of files.entries()) {
    checkAbort(signal)
    progress(index, files.length, 'Processing ' + file.name)
    const source = await decodeImage(file)
    try {
      let { width, height } = source
      const crop = id === 'crop-image' ? settings.crop : null
      if (id === 'crop-image') {
        if (!crop) throw new Error('Select a crop region first.')
        const error = cropRegionError(crop, source)
        if (error) throw new Error(error)
        width = crop.width
        height = crop.height
      }
      if (id === 'resize-image') {
        if (!Number.isSafeInteger(settings.width) || !Number.isSafeInteger(settings.height) || settings.width < 1 || settings.height < 1 || settings.width > 16384 || settings.height > 16384) throw new Error('Enter valid whole-number dimensions between 1 and 16384 pixels.')
        if (settings.keepAspect) {
          const ratio = Math.min(settings.width / width, settings.height / height)
          width = Math.max(1, Math.round(width * ratio)); height = Math.max(1, Math.round(height * ratio))
        } else { width = settings.width; height = settings.height }
      }
      const { canvas, context } = createCanvas(width, height)
      if (settings.format === 'image/jpeg') { context.fillStyle = 'white'; context.fillRect(0, 0, width, height) }
      let blob: Blob
      try {
        context.imageSmoothingQuality = 'high'
        if (crop) context.drawImage(source.image, crop.x, crop.y, crop.width, crop.height, 0, 0, width, height)
        else context.drawImage(source.image, 0, 0, width, height)
        blob = await canvasBlob(canvas, settings.format, settings.quality)
        checkAbort(signal)
      } finally { canvas.width = canvas.height = 0 }
      const suffix = id === 'crop-image' ? '-cropped' : id === 'resize-image' ? '-' + width + 'x' + height : id === 'compress-image' ? '-compressed' : '-converted'
      if (id === 'compress-image' && blob.size >= file.size) results.push({ name: file.name, blob: file, note: 'Original kept: this quality setting did not reduce its size.' })
      else results.push({ name: outputName(file.name, suffix, imageExtension(settings.format)), blob, note: width + ' × ' + height + ' px' })
    } finally { source.close() }
    progress(index + 1, files.length, 'Image ' + (index + 1) + ' ready')
    await nextFrame()
  }
  return results
}
export async function imagesToPdf(files: File[], progress: Progress, signal: AbortSignal): Promise<OutputFile[]> {
  const document = await PDFDocument.create()
  for (const [index, file] of files.entries()) {
    checkAbort(signal); progress(index, files.length, 'Adding ' + file.name)
    const source = await decodeImage(file)
    try {
      const { canvas, context } = createCanvas(source.width, source.height)
      context.fillStyle = 'white'; context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(source.image, 0, 0)
      const image = await document.embedJpg(await (await canvasBlob(canvas, 'image/jpeg', .94)).arrayBuffer())
      const [width, height] = source.width > source.height ? [842, 595] : [595, 842]
      const page = document.addPage([width, height])
      const scale = Math.min((width - 48) / image.width, (height - 48) / image.height)
      const w = image.width * scale; const h = image.height * scale
      page.drawImage(image, { x: (width - w) / 2, y: (height - h) / 2, width: w, height: h })
      canvas.width = canvas.height = 0
    } finally { source.close() }
    progress(index + 1, files.length, 'Page ' + (index + 1) + ' ready'); await nextFrame()
  }
  return [{ name: 'images.pdf', blob: new Blob([new Uint8Array(await document.save()).buffer], { type: 'application/pdf' }) }]
}
