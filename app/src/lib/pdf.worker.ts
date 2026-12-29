import { mergeDocuments, extractDocument, organiseDocument } from './pdf-core'
import { outputName } from './types'
import type { Settings, OutputFile } from './types'
type Request = { id: 'merge-pdf' | 'split-pdf' | 'organise-pdf'; files: File[]; settings: Settings }
const scope = self as unknown as { onmessage: ((event: MessageEvent<Request>) => void) | null; postMessage: (message: unknown) => void }
const pdfBlob = (bytes: Uint8Array) => new Blob([new Uint8Array(bytes).buffer], { type: 'application/pdf' })
scope.onmessage = async ({ data: { id, files, settings } }) => {
  try {
    const inputs = await Promise.all(files.map(file => file.arrayBuffer()))
    let output: OutputFile[]
    if (id === 'merge-pdf') {
      const bytes = await mergeDocuments(inputs, (done, total) => scope.postMessage({ type: 'progress', done, total, message: 'Combining documents' }))
      output = [{ name: 'merged.pdf', blob: pdfBlob(bytes) }]
    } else if (id === 'split-pdf') {
      const parts = await extractDocument(inputs[0], settings.range, settings.splitMode === 'individual')
      output = parts.map(part => ({ name: outputName(files[0].name, settings.splitMode === 'individual' ? '-page-' + part.page : '-extracted', 'pdf'), blob: pdfBlob(part.bytes) }))
    } else {
      const bytes = await organiseDocument(inputs[0], settings.pages)
      output = [{ name: outputName(files[0].name, '-organised', 'pdf'), blob: pdfBlob(bytes) }]
    }
    scope.postMessage({ type: 'complete', output })
  } catch (error) { scope.postMessage({ type: 'error', message: error instanceof Error ? error.message : 'Processing failed.' }) }
}
