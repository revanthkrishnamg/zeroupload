import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { PDFDocument, StandardFonts } from 'pdf-lib'
import { readFile } from 'node:fs/promises'

const network = new WeakMap<Page, string[]>()
test.beforeEach(({ page }) => {
  const suspicious: string[] = []
  network.set(page, suspicious)
  page.on('request', request => {
    const url = request.url()
    if (!url.startsWith('http://127.0.0.1:4173/') && !url.startsWith('blob:') && !url.startsWith('data:')) suspicious.push(url)
    if (request.method() !== 'GET' && request.method() !== 'HEAD') suspicious.push(request.method() + ' ' + url)
  })
})
test.afterEach(({ page }) => expect(network.get(page)).toEqual([]))

async function pdfFixture(name: string, count = 2) {
  const doc = await PDFDocument.create(); const font = await doc.embedFont(StandardFonts.Helvetica)
  for (let i = 0; i < count; i++) doc.addPage([400 + i * 30, 500]).drawText(name + ' Page ' + (i + 1), { x: 35, y: 400, font, size: 18 })
  return { name: name + '.pdf', mimeType: 'application/pdf', buffer: Buffer.from(await doc.save()) }
}
async function imageFixture(page: Page) {
  const data: string = await page.evaluate(() => {
    const c = document.createElement('canvas'); c.width = 320; c.height = 200
    const ctx = c.getContext('2d')!
    for (let x = 0; x < 320; x += 4) for (let y = 0; y < 200; y += 4) {
      ctx.fillStyle = 'rgb(' + (x * 17 % 255) + ',' + (y * 23 % 255) + ',' + ((x+y) * 13 % 255) + ')'; ctx.fillRect(x,y,4,4)
    }
    return c.toDataURL('image/png').split(',')[1]
  })
  return { name: 'sample.png', mimeType: 'image/png', buffer: Buffer.from(data, 'base64') }
}
async function download(page: Page) {
  await expect(page.getByRole('heading', { name:'Ready to download' })).toBeVisible({ timeout: 30_000 })
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name: 'Download' }).first().click()])
  return { name: file.suggestedFilename(), bytes: await readFile((await file.path())!) }
}
async function open(page: Page, route: string) { await page.goto('/#tool/'+route) }

test('tool directory filters and opens a workspace', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Your files. Never our servers.' })).toBeVisible()
  await page.getByRole('button', { name:'Compression', exact:true }).click()
  await expect(page.locator('.tool-card')).toHaveCount(2)
  await page.getByRole('textbox',{name:'Search tools'}).fill('image')
  await expect(page.locator('.tool-card')).toHaveCount(2)
  await page.getByRole('textbox',{name:'Search tools'}).fill('reduce image')
  await expect(page.locator('.tool-card')).toHaveCount(1)
  await page.locator('.tool-card').click()
  await expect(page.getByRole('heading',{name:'Compress Image',exact:true})).toBeVisible()
})

test('merge PDFs, reorder files, download and never send a file', async ({ page }) => {
  const suspicious: string[] = []
  page.on('request', request => {
    const url = request.url()
    if (!url.startsWith('http://127.0.0.1:4173/') && !url.startsWith('blob:') && !url.startsWith('data:')) suspicious.push(url)
    if (request.method() !== 'GET' && request.method() !== 'HEAD') suspicious.push(request.method()+' '+url)
  })
  await open(page, 'merge-pdf')
  await page.getByLabel('Select files').setInputFiles([await pdfFixture('first',2),await pdfFixture('second',1)])
  await expect(page.getByText('2 SELECTED')).toBeVisible()
  await page.getByRole('button',{name:'Move second.pdf up'}).click()
  await page.getByRole('button',{name:'Merge PDFs',exact:true}).click()
  const result = await download(page); expect(result.name).toBe('merged.pdf')
  const doc = await PDFDocument.load(result.bytes)
  expect(doc.getPageCount()).toBe(3)
  expect(doc.getPages().map(p=>p.getWidth())).toEqual([400,400,430])
  expect(suspicious).toEqual([])
})

test('split and organise PDFs', async ({ page }) => {
  await open(page,'split-pdf')
  await page.getByLabel('Select files').setInputFiles(await pdfFixture('three',3))
  await page.getByLabel('Page range').fill('2-3')
  await page.getByRole('button',{ name:'Split PDF',exact:true }).click()
  expect((await PDFDocument.load((await download(page)).bytes)).getPageCount()).toBe(2)
  await open(page,'organise-pdf')
  await page.getByLabel('Select files').setInputFiles(await pdfFixture('edit',2))
  await expect(page.getByRole('button',{name:'Rotate page 2'})).toBeVisible({timeout:20000})
  await page.getByRole('button',{name:'Move page 2 earlier'}).click()
  await page.getByRole('button',{name:'Rotate page 2'}).click()
  await page.getByRole('button',{ name:'Save PDF',exact:true }).click({timeout:20000})
  const doc = await PDFDocument.load((await download(page)).bytes)
  expect(doc.getPage(0).getWidth()).toBe(430); expect(doc.getPage(0).getRotation().angle).toBe(90)
})

test('PDF rendering and image-based compression', async ({ page }) => {
  await open(page,'pdf-to-image')
  await page.getByLabel('Select files').setInputFiles(await pdfFixture('export',2))
  await page.getByLabel('Page range').fill('1')
  await page.getByLabel('Output format').selectOption('image/png')
  await page.getByRole('button',{name:'Export images'}).click()
  const image = await download(page); expect(image.name).toContain('.png'); expect(image.bytes.subarray(0,4).toString('hex')).toBe('89504e47')
  await open(page,'compress-pdf')
  const fixture = await pdfFixture('compress',2)
  await page.getByLabel('Select files').setInputFiles(fixture)
  await page.getByRole('checkbox').check()
  await page.getByRole('button',{name:'Compress PDF',exact:true}).click()
  const result = await download(page)
  expect((await PDFDocument.load(result.bytes)).getPageCount()).toBe(2)
  expect(result.bytes.length).toBeLessThanOrEqual(fixture.buffer.length)
})

test('image conversion, resize, compression and image-to-PDF', async ({ page }) => {
  await open(page,'convert-image')
  const image = await imageFixture(page)
  await page.getByLabel('Select files').setInputFiles(image)
  await page.getByLabel('Output format').selectOption('image/webp')
  await page.getByRole('button',{name:'Convert images'}).click()
  expect((await download(page)).bytes.subarray(8,12).toString()).toBe('WEBP')
  await open(page,'resize-image')
  await page.getByLabel('Select files').setInputFiles(image)
  await page.getByLabel('Width (px)').fill('100')
  await page.getByLabel('Height (px)').fill('100')
  await page.getByLabel('Output format').selectOption('image/png')
  await page.getByRole('button',{name:'Resize images'}).click()
  const resized = (await download(page)).bytes
  expect(resized.readUInt32BE(16)).toBe(100); expect(resized.readUInt32BE(20)).toBe(63)
  await open(page,'compress-image')
  await page.getByLabel('Select files').setInputFiles(image)
  await page.getByRole('button',{name:'Compress images'}).click()
  expect((await download(page)).bytes.length).toBeLessThanOrEqual(image.buffer.length)
  await open(page,'image-to-pdf')
  await page.getByLabel('Select files').setInputFiles(image)
  await page.getByRole('button',{name:'Create PDF'}).click()
  expect((await PDFDocument.load((await download(page)).bytes)).getPageCount()).toBe(1)
})

test('rejects invalid file and fits mobile layout', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await expect(page.locator('.tool-card')).toHaveCount(10)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await open(page,'merge-pdf')
  await page.getByLabel('Select files').setInputFiles({name:'fake.pdf',mimeType:'application/pdf',buffer:Buffer.from('not a pdf')})
  await expect(page.getByRole('alert')).toContainText('not a valid PDF')
  await expect(page.getByRole('button',{name:'Merge PDFs'})).toBeDisabled()
})


test('tool cards keep consistent columns across filters and screen sizes', async ({ page }) => {
  for (const [width, columns] of [[1440, 3], [768, 2], [390, 1]] as const) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    const grid = page.locator('.tool-grid')
    const cards = page.locator('.tool-card')
    for (const [category, count] of [['All tools', 10], ['Image', 6], ['Compression', 2], ['PDF', 6], ['Conversion', 3]] as const) {
      await page.getByRole('button', { name: category, exact: true }).click()
      await expect(cards).toHaveCount(count)
      const layout = await grid.evaluate(element => {
        const { columnGap, gridTemplateColumns } = getComputedStyle(element)
        const bounds = element.getBoundingClientRect()
        return { width: bounds.width, x: bounds.x, gap: parseFloat(columnGap), columns: gridTemplateColumns.split(' ').length }
      })
      expect(layout.columns).toBe(columns)
      const expectedWidth = (layout.width - (columns - 1) * layout.gap) / columns
      for (let i = 0; i < count; i++) {
        const card = (await cards.nth(i).boundingBox())!
        expect(Math.abs(card.width - expectedWidth)).toBeLessThan(1)
        const expectedX = layout.x + (i % columns) * (expectedWidth + layout.gap)
        expect(Math.abs(card.x - expectedX)).toBeLessThan(1)
      }
    }
    await page.getByRole('textbox', { name: 'Search tools' }).fill('no matching tools')
    await expect(cards).toHaveCount(0)
    const empty = page.locator('.empty-search')
    await expect(empty).toBeVisible()
    expect(Math.abs((await empty.boundingBox())!.width - (await grid.boundingBox())!.width)).toBeLessThan(1)
    await page.getByRole('button', { name: 'Reset filters' }).click()
    await expect(cards).toHaveCount(10)
  }
})

test('header keeps only the main navigation links on desktop and mobile', async ({ page }) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    const header = page.getByRole('banner')
    const nav = header.getByRole('navigation', { name: 'Main navigation' })
    await expect(header.getByRole('link', { name: 'ZeroUpload home' })).toBeVisible()
    await expect(nav.getByRole('link')).toHaveCount(3)
    await expect(nav.getByRole('link', { name: 'All Tools' })).toHaveAttribute('href', '#tools')
    await expect(nav.getByRole('link', { name: 'How It Works' })).toHaveAttribute('href', '#how-it-works')
    await expect(nav.getByRole('link', { name: 'Privacy' })).toHaveAttribute('href', '#privacy')
    await expect(header.getByRole('link')).toHaveCount(4)
    await expect(header.getByRole('link', { name: 'GitHub' })).toHaveCount(0)
    await expect(page.getByRole('link', { name: 'Inspect the source' })).toHaveAttribute('href', 'https://github.com/revanthkrishnamg/zeroupload')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
})

test('crop image preserves the selected pixels and exports requested dimensions', async ({ page }) => {
  await open(page, 'crop-image')
  await page.getByLabel('Select files').setInputFiles(await imageFixture(page))
  await expect(page.getByLabel('Width (px)', { exact: true })).toHaveValue('320')
  await page.getByLabel('Output format').selectOption('image/png')
  await page.getByLabel('X (px)', { exact: true }).fill('20')
  await page.getByLabel('Y (px)', { exact: true }).fill('30')
  await page.getByLabel('Width (px)', { exact: true }).fill('100')
  await page.getByLabel('Height (px)', { exact: true }).fill('80')
  await page.getByRole('button', { name: 'Crop Image', exact: true }).click()
  const result = await download(page)
  expect(result.name).toBe('sample-cropped.png')
  expect(result.bytes.subarray(0, 4).toString('hex')).toBe('89504e47')
  expect(result.bytes.readUInt32BE(16)).toBe(100)
  expect(result.bytes.readUInt32BE(20)).toBe(80)

  // The first output pixel must be the original pixel at (20, 30).
  // The generated fixture uses 4px tiles, so (20, 30) is in the (20, 28) tile.
  const pixel = await page.evaluate(async encoded => {
    const bytes = Uint8Array.from(atob(encoded), char => char.charCodeAt(0))
    const bitmap = await createImageBitmap(new Blob([bytes], { type: 'image/png' }))
    try {
      const canvas = document.createElement('canvas')
      canvas.width = bitmap.width; canvas.height = bitmap.height
      const context = canvas.getContext('2d')!
      context.drawImage(bitmap, 0, 0)
      return [...context.getImageData(0, 0, 1, 1).data]
    } finally { bitmap.close() }
  }, result.bytes.toString('base64'))
  expect(pixel).toEqual([85, 134, 114, 255])
  await expect(page.getByRole('img', { name: 'Generated image preview' })).toBeVisible()
})

test('crop validates bounds and resets when a file is replaced', async ({ page }) => {
  await open(page, 'crop-image')
  const fixture = await imageFixture(page)
  await page.getByLabel('Select files').setInputFiles(fixture)
  const x = page.getByLabel('X (px)', { exact: true })
  const width = page.getByLabel('Width (px)', { exact: true })
  const process = page.getByRole('button', { name: 'Crop Image', exact: true })
  await expect(width).toHaveValue('320')
  await x.fill('300')
  await expect(page.getByRole('alert')).toContainText('outside')
  await expect(process).toBeDisabled()
  await x.fill('-1')
  await expect(page.getByRole('alert')).toContainText('whole-number')
  await expect(process).toBeDisabled()
  await x.fill('')
  await expect(process).toBeDisabled()
  await page.getByRole('button', { name: 'Reset crop' }).click()
  await expect(x).toHaveValue('0')
  await expect(width).toHaveValue('320')
  await expect(process).toBeEnabled()
  await width.fill('100')
  await page.getByLabel('Select files').setInputFiles({ ...fixture, name: 'replacement.png' })
  await expect(width).toHaveValue('320')
  await expect(page.getByText('replacement.png', { exact: true })).toBeVisible()
})

test('dragging the crop preview maps scaled mobile coordinates to source pixels', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await open(page, 'crop-image')
  await page.getByLabel('Select files').setInputFiles(await imageFixture(page))
  const preview = page.getByTestId('crop-surface')
  await expect(preview.locator('.crop-selection')).toBeVisible()
  await preview.scrollIntoViewIfNeeded()
  const box = (await preview.boundingBox())!
  await page.mouse.move(box.x + box.width * .75, box.y + box.height * .75)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * .25, box.y + box.height * .25, { steps: 8 })
  await page.mouse.up()
  for (const [label, expected] of [['X (px)', 80], ['Y (px)', 50], ['Width (px)', 160], ['Height (px)', 100]] as const) {
    expect(Math.abs(Number(await page.getByLabel(label, { exact: true }).inputValue()) - expected)).toBeLessThanOrEqual(2)
  }
  await page.getByLabel('Output format').selectOption('image/png')
  await page.getByRole('button', { name: 'Crop Image', exact: true }).click()
  const result = await download(page)
  expect(Math.abs(result.bytes.readUInt32BE(16) - 160)).toBeLessThanOrEqual(2)
  expect(Math.abs(result.bytes.readUInt32BE(20) - 100)).toBeLessThanOrEqual(2)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})
