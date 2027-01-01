import { ArrowDown, ArrowUp, RotateCw, X, FileText } from 'lucide-react'
import type { Tool } from '../lib/tools'
import type { CropRegion, ImageDimensions, ImageFormat, PageItem, Settings } from '../lib/types'
import { cropRegionError, fullImageRegion } from '../lib/crop'

type Props = { tool: Tool; settings: Settings; update: <K extends keyof Settings>(key: K, value: Settings[K]) => void; previewBusy: boolean; busy: boolean; cropSize?: ImageDimensions }
export default function ToolSettings({ tool, settings, update, previewBusy, busy, cropSize }: Props) {
  const id = tool.id
  const imageFormat = id === 'pdf-to-image' || id === 'compress-image' || id === 'convert-image' || id === 'resize-image' || id === 'crop-image'
  const quality = id === 'compress-pdf' || imageFormat && settings.format !== 'image/png'
  const range = id === 'split-pdf' || id === 'pdf-to-image'
  const dpi = id === 'compress-pdf' || id === 'pdf-to-image'
  const reorder = (index: number, dir: -1 | 1) => {
    const next = [...settings.pages]; [next[index], next[index + dir]] = [next[index + dir], next[index]]; update('pages', next)
  }
  const changePage = (index: number, patch: Partial<PageItem>) => update('pages', settings.pages.map((page, i) => i === index ? { ...page, ...patch } : page))
  return <fieldset className="settings" disabled={busy}>
    <legend>Processing settings</legend>
    {id === 'merge-pdf' && <p className="field-note">Files will be merged in the order shown. Use the arrows to change their order.</p>}
    {id === 'image-to-pdf' && <p className="field-note">One image per A4 page, fitted within the margins with orientation selected automatically. Images are encoded as JPEG on a white background.</p>}
    {range && <label className="field">Page range<input value={settings.range} onChange={e => update('range', e.target.value)} placeholder="All pages, e.g. 1, 3-5"/><small>Leave blank to include all pages.</small></label>}
    {id === 'split-pdf' && <label className="field">Output<select value={settings.splitMode} onChange={e => update('splitMode', e.target.value as Settings['splitMode'])}><option value="extract">One PDF with selected pages</option><option value="individual">Separate PDF for every selected page</option></select></label>}
    {imageFormat && <label className="field">Output format<select value={settings.format} onChange={e => update('format', e.target.value as ImageFormat)}><option value="image/jpeg">JPG</option>{id !== 'compress-image' && <option value="image/png">PNG</option>}<option value="image/webp">WebP</option></select></label>}
    {dpi && <label className="field">Resolution<select value={settings.dpi} onChange={e => update('dpi', Number(e.target.value))}><option value={72}>72 DPI — smaller</option><option value={120}>120 DPI — balanced</option><option value={150}>150 DPI — higher resolution</option><option value={200}>200 DPI — high resolution</option></select></label>}
    {quality && <label className="field">Quality <span className="mono field-value">{Math.round(settings.quality * 100)}%</span><input type="range" min=".1" max="1" step=".01" value={settings.quality} onChange={e => update('quality', Number(e.target.value))}/><small>Lower quality generally creates smaller files.</small></label>}
    {id === 'resize-image' && <><div className="dimensions"><label className="field">Width (px)<input type="number" min={1} max={16384} value={settings.width} onChange={e => update('width', Number(e.target.value))}/></label><label className="field">Height (px)<input type="number" min={1} max={16384} value={settings.height} onChange={e => update('height', Number(e.target.value))}/></label></div><label className="check-label"><input type="checkbox" checked={settings.keepAspect} onChange={e => update('keepAspect', e.target.checked)}/> Fit within dimensions (keep aspect ratio)</label></>}
    {id === 'crop-image' && cropSize && settings.crop && <CropControls
      crop={settings.crop}
      size={cropSize}
      update={crop => update('crop', crop)}
    />}
    {id === 'compress-pdf' && <div className="notice"><strong>Image-based compression</strong><p>This renders the pages into images, so selectable text, hyperlinks, forms and digital signatures will not be preserved. The original is kept if the result is larger.</p><label className="check-label"><input type="checkbox" checked={settings.confirmRaster} onChange={e => update('confirmRaster', e.target.checked)}/> I understand and want to continue.</label></div>}
    {id === 'organise-pdf' && <><p className="field-note">Move, rotate or remove pages. Keep at least one page.</p>{previewBusy && <p role="status" className="field-note">Loading page previews…</p>}<div className="page-grid">
      {settings.pages.map((page, index) => <article className="page-card" key={page.number}><div className="page-preview">{page.preview ? <img src={page.preview} alt={'Page ' + page.number} style={{ transform: 'rotate(' + page.rotation + 'deg)' }}/> : <FileText size={28} strokeWidth={1.3}/>}</div><div className="page-meta"><span className="mono">PAGE {page.number}</span><span>{page.rotation}°</span></div><div className="page-actions"><button className="icon-button" aria-label={'Move page ' + page.number + ' earlier'} disabled={index === 0} onClick={() => reorder(index, -1)}><ArrowUp size={15}/></button><button className="icon-button" aria-label={'Move page ' + page.number + ' later'} disabled={index === settings.pages.length - 1} onClick={() => reorder(index, 1)}><ArrowDown size={15}/></button><button className="icon-button" aria-label={'Rotate page ' + page.number} onClick={() => changePage(index, { rotation: (page.rotation + 90) % 360 })}><RotateCw size={15}/></button><button className="icon-button" aria-label={'Remove page ' + page.number} disabled={settings.pages.length === 1} onClick={() => update('pages', settings.pages.filter(p => p.number !== page.number))}><X size={15}/></button></div></article>)}
      </div>{settings.pages.length > 60 && <p className="field-note">Thumbnails are available for the first 60 original pages; all pages can be reordered.</p>}</>}
  </fieldset>
}

function CropControls({ crop, size, update }: { crop: CropRegion; size: ImageDimensions; update: (crop: CropRegion) => void }) {
  const fields = [
    ['x', 'X (px)', size.width - 1],
    ['y', 'Y (px)', size.height - 1],
    ['width', 'Width (px)', size.width],
    ['height', 'Height (px)', size.height],
  ] as const
  const error = cropRegionError(crop, size)

  return <>
    <p className="field-note">Set the crop region in original image pixels. Source: {size.width} × {size.height} px.</p>
    <div className="dimensions">
      {fields.map(([key, label, max]) => <label className="field" key={key}>
        {label}
        <input
          type="number"
          min={key === 'x' || key === 'y' ? 0 : 1}
          max={max}
          step={1}
          value={Number.isFinite(crop[key]) ? crop[key] : ''}
          onChange={event => update({ ...crop, [key]: event.currentTarget.valueAsNumber })}
          aria-invalid={!!error}
        />
      </label>)}
    </div>
    {error && <p className="field-note crop-error" role="alert">{error}</p>}
    <button className="button secondary" type="button" onClick={() => update(fullImageRegion(size))}>Reset crop</button>
  </>
}
