import { describe, expect, it } from 'vitest'
import { cropRegionError, fullImageRegion, imagePoint, regionFromPoints } from '../src/lib/crop'

const size = { width: 400, height: 300 }

describe('crop geometry', () => {
  it('starts with the full source image', () => {
    expect(fullImageRegion(size)).toEqual({ x: 0, y: 0, width: 400, height: 300 })
    expect(cropRegionError(fullImageRegion(size), size)).toBeNull()
  })
  it('accepts a region touching the right and bottom boundaries', () => {
    expect(cropRegionError({ x: 300, y: 250, width: 100, height: 50 }, size)).toBeNull()
  })
  it.each([
    { x: -1, y: 0, width: 5, height: 5 },
    { x: 0, y: -1, width: 5, height: 5 },
    { x: 0, y: 0, width: 0, height: 5 },
    { x: 0, y: 0, width: 5, height: -1 },
    { x: 0.5, y: 0, width: 5, height: 5 },
    { x: NaN, y: 0, width: 5, height: 5 },
  ])('rejects invalid coordinates: %j', crop => {
    expect(cropRegionError(crop, size)).toContain('whole-number')
  })
  it.each([
    { x: 399, y: 0, width: 2, height: 5 },
    { x: 0, y: 299, width: 5, height: 2 },
  ])('rejects a region outside the image: %j', crop => {
    expect(cropRegionError(crop, size)).toContain('outside')
  })
  it('maps preview coordinates to original pixels at any scale', () => {
    expect(imagePoint({ x: 50, y: 25 }, { width: 200, height: 150 }, size)).toEqual({ x: 100, y: 50 })
    expect(imagePoint({ x: 100, y: 50 }, { width: 400, height: 300 }, size)).toEqual({ x: 100, y: 50 })
  })
  it('clamps pointer positions outside the preview', () => {
    expect(imagePoint({ x: -10, y: 200 }, { width: 200, height: 150 }, size)).toEqual({ x: 0, y: 300 })
  })
  it('supports reverse-direction dragging', () => {
    const a = { x: 300, y: 250 }, b = { x: 100, y: 50 }
    expect(regionFromPoints(a, b)).toEqual({ x: 100, y: 50, width: 200, height: 200 })
    expect(regionFromPoints(b, a)).toEqual(regionFromPoints(a, b))
  })
  it('ignores empty drags', () => {
    expect(regionFromPoints({ x: 100, y: 50 }, { x: 100, y: 100 })).toBeNull()
  })
})
