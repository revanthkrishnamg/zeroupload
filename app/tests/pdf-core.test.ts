import { describe, expect, it } from 'vitest'
import { PDFDocument } from 'pdf-lib'
import { mergeDocuments, extractDocument, organiseDocument } from '../src/lib/pdf-core'
import { parsePageRange } from '../src/lib/types'
import { validateFile } from '../src/lib/validation'

async function fixture(sizes: number[]) {
  const document = await PDFDocument.create()
  sizes.forEach(width => document.addPage([width, 500]))
  const bytes = await document.save()
  return new Uint8Array(bytes).buffer
}
describe('PDF operations', () => {
  it('merges the selected documents in order', async () => {
    const result = await PDFDocument.load(await mergeDocuments([await fixture([100, 200]), await fixture([300])]))
    expect(result.getPages().map(page => page.getWidth())).toEqual([100, 200, 300])
  })
  it('extracts arbitrary page ranges in requested order', async () => {
    const results = await extractDocument(await fixture([100, 200, 300]), '3,1-2', false)
    const result = await PDFDocument.load(results[0].bytes)
    expect(result.getPages().map(page => page.getWidth())).toEqual([300, 100, 200])
  })
  it('splits into individual files', async () => {
    const results = await extractDocument(await fixture([100, 200]), '', true)
    expect(results.length).toBe(2)
    for (const result of results) expect((await PDFDocument.load(result.bytes)).getPageCount()).toBe(1)
  })
  it('reorders, removes and rotates pages', async () => {
    const result = await PDFDocument.load(await organiseDocument(await fixture([100,200,300]), [{ number: 3, rotation: 90 }, { number: 1, rotation: 0 }]))
    expect(result.getPages().map(page => page.getWidth())).toEqual([300, 100])
    expect(result.getPage(0).getRotation().angle).toBe(90)
  })
  it('rejects invalid PDFs', async () => {
    await expect(mergeDocuments([new Uint8Array([1,2,3]).buffer])).rejects.toThrow('Could not open')
  })
})
describe('validation', () => {
  it('parses page ranges and excludes duplicates', () => expect(parsePageRange('1-3,2,5',5)).toEqual([0,1,2,4]))
  it('rejects reversed and out-of-bounds ranges', () => {
    expect(() => parsePageRange('3-1',5)).toThrow()
    expect(() => parsePageRange('9',5)).toThrow()
  })
  it('checks file bytes rather than trusting filenames', async () => {
    await expect(validateFile(new File(['not PDF'],'fake.pdf',{type:'application/pdf'}),'pdf')).rejects.toThrow('not a valid PDF')
    await expect(validateFile(new File([await fixture([100])],'valid.pdf',{type:'application/pdf'}),'pdf')).resolves.toBeUndefined()
  })
})
