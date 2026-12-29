import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, DragEvent } from 'react'
import { ArrowDown, ArrowUp, Download, FileText, Image as ImageIcon, Plus, Upload, X, ExternalLink } from 'lucide-react'
import type { OutputFile } from '../lib/types'
import { formatSize } from '../lib/types'

export type SelectedFile = { id: number; file: File }
function useObjectUrl(blob: Blob) {
  const [url, setUrl] = useState('')
  useEffect(() => {
    const value = URL.createObjectURL(blob); setUrl(value)
    return () => URL.revokeObjectURL(value)
  }, [blob])
  return url
}
export function FilePicker({ kind, multiple, hasFiles, disabled, add }: { kind: 'pdf' | 'image'; multiple: boolean; hasFiles: boolean; disabled: boolean; add: (files: File[]) => void }) {
  const [drag, setDrag] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const format = kind === 'pdf' ? 'PDF' : 'JPG, PNG or WebP'
  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault(); setDrag(false)
    if (!disabled) add(Array.from(e.dataTransfer.files))
  }
  function onChange(e: ChangeEvent<HTMLInputElement>) {
    add(Array.from(e.currentTarget.files ?? [])); e.currentTarget.value = ''
  }
  return <div className={'dropzone' + (drag ? ' dragging' : '') + (hasFiles ? ' compact' : '')} onDragOver={e => { e.preventDefault(); if (!disabled) setDrag(true) }} onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDrag(false) }} onDrop={onDrop}>
    <input className="hidden-input" type="file" ref={input} accept={kind === 'pdf' ? '.pdf,application/pdf' : '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp'} multiple={multiple} aria-label="Select files" onChange={onChange} disabled={disabled}/>
    <div className="drop-icon"><Upload size={26} strokeWidth={1.5}/></div><div className="drop-copy"><h3>{drag ? 'Release to add files' : hasFiles ? multiple ? 'Add more files' : 'Replace your file' : 'Drop your ' + (kind === 'pdf' ? 'PDF files' : 'images') + ' here'}</h3><p>{format} · Up to 150 MiB per file</p></div>
    <button className="button primary" type="button" disabled={disabled} onClick={() => input.current?.click()}><Plus size={17}/>{hasFiles ? multiple ? 'Add files' : 'Replace file' : multiple ? 'Select files' : 'Select file'}</button>
  </div>
}
export function FileRow({ item, index, length, disabled, move, remove }: { item: SelectedFile; index: number; length: number; disabled: boolean; move: (index: number, dir: -1 | 1) => void; remove: (id: number) => void }) {
  const isImage = /\.(png|jpe?g|webp)$/i.test(item.file.name) || item.file.type.startsWith('image/')
  const url = useObjectUrl(item.file)
  return <li className="file-row">
    <div className="file-thumbnail">{isImage && url ? <img src={url} alt=""/> : isImage ? <ImageIcon size={22}/> : <FileText size={22} strokeWidth={1.5}/>}</div>
    <div className="file-info"><strong title={item.file.name}>{item.file.name}</strong><small className="mono">{formatSize(item.file.size)}</small></div>
    <div className="file-actions">
      {url && <a className="icon-button" href={url} target="_blank" rel="noreferrer" aria-label={'Preview ' + item.file.name} title="Preview"><ExternalLink size={16}/></a>}
      {length > 1 && <><button className="icon-button" disabled={disabled || index === 0} aria-label={'Move ' + item.file.name + ' up'} onClick={() => move(index, -1)}><ArrowUp size={16}/></button><button className="icon-button" disabled={disabled || index === length - 1} aria-label={'Move ' + item.file.name + ' down'} onClick={() => move(index, 1)}><ArrowDown size={16}/></button></>}
      <button className="icon-button" disabled={disabled} aria-label={'Remove ' + item.file.name} onClick={() => remove(item.id)}><X size={17}/></button>
    </div>
  </li>
}
export function ResultRow({ result }: { result: OutputFile }) {
  const url = useObjectUrl(result.blob)
  return <li className="result-row"><FileText size={24} strokeWidth={1.5}/><div className="file-info"><strong>{result.name}</strong><small className="mono">{formatSize(result.blob.size)}</small>{result.note && <p>{result.note}</p>}</div>{url && <a className="button secondary" download={result.name} href={url}><Download size={16}/> Download</a>}</li>
}
