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
  await expect(page.locator('.tool-card')).toHaveCount(9)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await open(page,'merge-pdf')
  await page.getByLabel('Select files').setInputFiles({name:'fake.pdf',mimeType:'application/pdf',buffer:Buffer.from('not a pdf')})
  await expect(page.getByRole('alert')).toContainText('not a valid PDF')
  await expect(page.getByRole('button',{name:'Merge PDFs'})).toBeDisabled()
})


test('filtered tool rows have no unused grid cells', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  for (const [category, count] of [['Image', 5], ['Compression', 2], ['PDF', 6], ['Conversion', 3]] as const) {
    await page.getByRole('button', { name: category, exact: true }).click()
    await expect(page.locator('.tool-card')).toHaveCount(count)
    const grid = await page.locator('.tool-grid').boundingBox()
    const last = await page.locator('.tool-card').last().boundingBox()
    expect(grid).not.toBeNull()
    expect(last).not.toBeNull()
    expect(Math.abs((grid!.x + grid!.width - 1) - (last!.x + last!.width))).toBeLessThan(2)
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
