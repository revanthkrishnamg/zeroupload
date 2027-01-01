import type { CropRegion, ImageDimensions } from './types'

type Point = { x: number; y: number }

export function fullImageRegion(size: ImageDimensions): CropRegion {
  return { x: 0, y: 0, width: size.width, height: size.height }
}

export function cropRegionError(region: CropRegion, size: ImageDimensions): string | null {
  const { x, y, width, height } = region
  if (![x, y, width, height].every(Number.isSafeInteger) || x < 0 || y < 0 || width < 1 || height < 1) {
    return 'Enter whole-number crop coordinates with a positive width and height.'
  }
  if (x + width > size.width || y + height > size.height) {
    return 'The crop region extends outside the original image.'
  }
  return null
}

// Convert scaled preview coordinates to original image pixels.
export function imagePoint(point: Point, bounds: ImageDimensions, size: ImageDimensions): Point {
  const clamp = (value: number, max: number) => Math.max(0, Math.min(max, Math.round(value)))
  return {
    x: clamp(point.x * size.width / bounds.width, size.width),
    y: clamp(point.y * size.height / bounds.height, size.height),
  }
}

// Dragging in any direction produces the same rectangle.
export function regionFromPoints(start: Point, end: Point): CropRegion | null {
  const width = Math.abs(end.x - start.x)
  const height = Math.abs(end.y - start.y)
  if (!width || !height) return null
  return { x: Math.min(start.x, end.x), y: Math.min(start.y, end.y), width, height }
}
