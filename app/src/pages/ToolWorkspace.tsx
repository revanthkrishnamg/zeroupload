import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, CheckCircle2, LoaderCircle, ShieldCheck } from 'lucide-react'
import { FilePicker, FileRow, ResultRow } from '../components/FileControls'
import type { SelectedFile } from '../components/FileControls'
import ToolSettings from '../components/ToolSettings'
import CropPreview from '../components/CropPreview'
import { defaultSettings, formatSize } from '../lib/types'
import type { ImageDimensions, OutputFile, Settings } from '../lib/types'
import type { Tool } from '../lib/tools'
import { validateFile } from '../lib/validation'
import { processFiles } from '../lib/process'
import { cropRegionError, fullImageRegion } from '../lib/crop'

export default function ToolWorkspace({ tool }: { tool: Tool }) {
  const [files, setFiles] = useState<SelectedFile[]>([])
  const [settings, setSettings] = useState<Settings>({ ...defaultSettings })
  const [error, setError] = useState('')
  const [validating, setValidating] = useState(false)
  const [busy, setBusy] = useState(false)
  const [previewBusy, setPreviewBusy] = useState(false)
  const [progress, setProgress] = useState({ done: 0, total: 1, message: '' })
  const [results, setResults] = useState<OutputFile[]>([])
  const [inputSize, setInputSize] = useState(0)
  const [cropSize, setCropSize] = useState<ImageDimensions>()
  const nextId = useRef(0)
  const controller = useRef<AbortController | null>(null)
  const firstFile = files[0]?.file
  const mounted = useRef(true)

  useEffect(() => { mounted.current = true; return () => { mounted.current = false; controller.current?.abort() } }, [])
  useEffect(() => {
    if (tool.id !== 'organise-pdf' || !firstFile) return
    const abort = new AbortController()
    setPreviewBusy(true)
    let first = true
    import('../lib/pdf-render').then(({ pdfPreviews }) => pdfPreviews(firstFile, pages => {
      if (abort.signal.aborted) return
      if (first) { first = false; setSettings(previous => ({ ...previous, pages })) }
      else setSettings(previous => ({ ...previous, pages: previous.pages.map(page => ({ ...page, preview: pages[page.number - 1]?.preview })) }))
    }, abort.signal)).catch(e => { if (!abort.signal.aborted) setError(e instanceof Error ? e.message : 'Could not load pages.') }).finally(() => { if (!abort.signal.aborted) setPreviewBusy(false) })
    return () => abort.abort()
  }, [tool.id, firstFile])

  function update<K extends keyof Settings>(key: K, value: Settings[K]) {
    setSettings(previous => ({ ...previous, [key]: value })); setResults([])
  }
  async function add(incoming: File[]) {
    if (busy || validating || !incoming.length) return
    setValidating(true); setError('')
    const accepted: SelectedFile[] = []; const errors: string[] = []
    for (const file of incoming) {
      try { await validateFile(file, tool.input); accepted.push({ id: nextId.current++, file }) }
      catch (e) { errors.push(e instanceof Error ? e.message : 'Unsupported file.') }
    }
    // Read the real decoded dimensions before enabling crop controls.
    let size: ImageDimensions | undefined
    if (tool.id === 'crop-image' && accepted.length) {
      try {
        const { decodeImage } = await import('../lib/images')
        const source = await decodeImage(accepted[0].file)
        try { size = { width: source.width, height: source.height } }
        finally { source.close() }
      } catch (e) {
        errors.push(e instanceof Error ? e.message : 'Could not decode the selected image.')
        accepted.length = 0
      }
    }
    if (!mounted.current) return
    if (accepted.length) {
      setFiles(old => tool.multiple ? [...old, ...accepted] : [accepted[0]])
      setCropSize(size)
      setResults([]); setSettings(previous => ({ ...previous, pages: [], crop: size ? fullImageRegion(size) : null }))
    }
    if (errors.length) setError(errors.join(' '))
    setValidating(false)
  }
  function remove(id: number) { setFiles(old => old.filter(item => item.id !== id)); setResults([]); setError(''); setSettings(old => ({ ...old, pages: [], crop: null })); setCropSize(undefined) }
  function move(index: number, direction: -1 | 1) {
    setFiles(old => { const next = [...old]; const target = index + direction; if (target < 0 || target >= next.length) return old; [next[index], next[target]] = [next[target], next[index]]; return next }); setResults([])
  }
  function clear() { setFiles([]); setResults([]); setError(''); setSettings({ ...defaultSettings }); setPreviewBusy(false); setCropSize(undefined) }
  const total = files.reduce((sum, item) => sum + item.file.size, 0)
  const cropInvalid = tool.id === 'crop-image' && (!cropSize || !settings.crop || !!cropRegionError(settings.crop, cropSize))
  const disabled = cropInvalid || busy || validating || files.length < tool.minFiles || (tool.id === 'organise-pdf' && (!settings.pages.length || previewBusy)) || (tool.id === 'compress-pdf' && !settings.confirmRaster)
  async function run() {
    if (disabled) return
    setError(''); setResults([]); setBusy(true); setInputSize(total)
    setProgress({ done: 0, total: 1, message: 'Preparing files' })
    const abort = new AbortController(); controller.current = abort
    try {
      const output = await processFiles(tool.id, files.map(item => item.file), settings, (done, total, message) => { if (!abort.signal.aborted && mounted.current) setProgress({ done, total, message }) }, abort.signal)
      if (!abort.signal.aborted && mounted.current) setResults(output)
    } catch (e) { if (!abort.signal.aborted && mounted.current) setError(e instanceof Error ? e.message : 'Unable to process files.') }
    finally { if (mounted.current) { setBusy(false); controller.current = null } }
  }
  const Icon = tool.icon
  const outputSize = results.reduce((sum, result) => sum + result.blob.size, 0)
  const compression = tool.id === 'compress-pdf' || tool.id === 'compress-image'
  return <main className="workspace-page shell">
    <a href="#tools" className="back-link"><ArrowLeft size={16}/> All tools</a>
    <div className="workspace-title"><div className="workspace-icon"><Icon size={29} strokeWidth={1.5}/></div><div><h1>{tool.name}</h1><p>{tool.description}</p></div><div className="local-indicator"><ShieldCheck size={16}/> Local processing</div></div>
    <div className="workspace-layout">
      <section className="workspace-panel" aria-label="Selected files">
        <div className="panel-heading"><h2>Files</h2><span className="mono">{files.length} SELECTED{files.length ? ' · ' + formatSize(total) : ''}</span></div>
        <FilePicker kind={tool.input} multiple={tool.multiple} disabled={busy || validating} hasFiles={files.length > 0} add={add}/>
        {validating && <p role="status" className="field-note">Checking file signatures…</p>}
        {files.length > 0 && <><div className="list-heading"><span>{files.length} {files.length === 1 ? 'file' : 'files'}</span><button className="text-button" disabled={busy || validating} onClick={clear}>Clear all</button></div><ul className="file-list">{files.map((item, index) => <FileRow key={item.id} item={item} index={index} length={files.length} disabled={busy} move={move} remove={remove}/>)}</ul></>}
        {tool.id === 'crop-image' && files[0] && cropSize && settings.crop && <CropPreview
          key={files[0].id}
          file={files[0].file}
          size={cropSize}
          crop={settings.crop}
          disabled={busy || validating}
          update={crop => update('crop', crop)}
        />}
        {!files.length && <div className="empty-files"><ShieldCheck size={17}/><span>Your files stay in your browser and are not uploaded.</span></div>}
      </section>
      <section className="workspace-panel settings-panel" aria-label="Processing options">
        <ToolSettings tool={tool} settings={settings} update={update} busy={busy || validating} previewBusy={previewBusy} cropSize={cropSize}/>
        {!files.length && <p className="field-note">Add {tool.minFiles > 1 ? 'at least ' + tool.minFiles + ' files' : 'a file'} to begin.</p>}
        <div className="actions-area"><button className="button primary process-button" disabled={disabled} onClick={run}>{busy ? <><LoaderCircle className="spinner" size={19}/> Processing locally</> : <>{tool.action}<ArrowRight size={18}/></>}</button>{busy && <><div className="progress-track"><div style={{ width: Math.round(progress.done / Math.max(1, progress.total) * 100) + '%' }}/></div><div className="progress-label" role="status">{progress.message}<button className="text-button" onClick={() => controller.current?.abort()}>Cancel</button></div></>}</div>
      </section>
    </div>
    {error && <div className="error-panel" role="alert"><strong>Something needs attention</strong><p>{error}</p></div>}
    {results.length > 0 && <section className="workspace-panel results-panel" aria-label="Processing results"><div className="result-heading"><CheckCircle2 size={22}/><div><h2>Ready to download</h2><p>{results.length} {results.length === 1 ? 'file' : 'files'} · {formatSize(outputSize)}{compression && inputSize > outputSize ? ' · ' + Math.round((inputSize - outputSize) / inputSize * 100) + '% smaller' : ''}</p></div></div><ul className="result-list">{results.map((result, index) => <ResultRow result={result} key={index}/>)}</ul></section>}
  </main>
}
