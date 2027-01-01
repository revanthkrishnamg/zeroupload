import { useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { cropRegionError, imagePoint, regionFromPoints } from '../lib/crop'
import type { CropRegion, ImageDimensions } from '../lib/types'
import { useObjectUrl } from '../hooks/useObjectUrl'

type Props = {
  file: File
  size: ImageDimensions
  crop: CropRegion
  disabled: boolean
  update: (region: CropRegion) => void
}

// The workspace owns the crop; this component only displays and edits it.
export default function CropPreview({ file, size, crop, disabled, update }: Props) {
  const url = useObjectUrl(file)
  const [loaded, setLoaded] = useState(false)
  const [failed, setFailed] = useState(false)
  const drag = useRef<{ id: number; start: { x: number; y: number } } | null>(null)

  function point(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    return imagePoint({ x: event.clientX - rect.left, y: event.clientY - rect.top }, rect, size)
  }
  function start(event: PointerEvent<HTMLDivElement>) {
    if (disabled || !loaded || event.button !== 0 || !event.isPrimary) return
    event.preventDefault()
    drag.current = { id: event.pointerId, start: point(event) }
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  function move(event: PointerEvent<HTMLDivElement>) {
    const active = drag.current
    if (disabled || !active || active.id !== event.pointerId) return
    const region = regionFromPoints(active.start, point(event))
    if (region) update(region)
  }
  function finish(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id !== event.pointerId) return
    move(event)
    drag.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
  }
  function cancel(event: PointerEvent<HTMLDivElement>) {
    if (drag.current?.id === event.pointerId) drag.current = null
  }

  const valid = !cropRegionError(crop, size)
  return <div className="crop-preview">
    <div className="crop-preview-heading">
      <h3>Crop preview</h3>
      <span className="mono">{size.width} × {size.height} PX</span>
    </div>
    <p className="field-note">Drag across the image to select a region, or enter exact coordinates in the settings.</p>
    {failed ? <p className="field-note crop-error">Preview unavailable. You can still enter exact coordinates.</p> :
      <div className="crop-stage">
        {url && <div
          className={'crop-surface' + (disabled ? ' disabled' : '')}
          data-testid="crop-surface"
          onPointerDown={start}
          onPointerMove={move}
          onPointerUp={finish}
          onPointerCancel={cancel}
          onLostPointerCapture={cancel}
        >
          <img src={url} alt="Original image for cropping" draggable={false} onLoad={() => setLoaded(true)} onError={() => setFailed(true)}/>
          {loaded && valid && <div className="crop-selection" aria-hidden="true" style={{
            left: crop.x / size.width * 100 + '%',
            top: crop.y / size.height * 100 + '%',
            width: crop.width / size.width * 100 + '%',
            height: crop.height / size.height * 100 + '%',
          }}/>}
        </div>}
        {!loaded && <p className="field-note" role="status">Loading preview…</p>}
      </div>
    }
    {valid && <p className="mono crop-preview-size">SELECTED: {crop.width} × {crop.height} PX</p>}
  </div>
}
