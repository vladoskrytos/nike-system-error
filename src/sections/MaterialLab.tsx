import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
} from 'react'
import { analysis } from '../store/analysis'
import { finishes, lab } from '../store/materialLab'
import '../styles/materialLab.css'

function Sample({ index }: { index: number }) {
  return (
    <span aria-hidden="true" className={'sample sample-' + index}>
      {index === 3 && (
        <svg
          viewBox="-25 -25 50 50"
          fill="none"
          stroke="currentColor"
          strokeWidth=".75"
        >
          <circle r="24" />
          {[-18, -12, -6, 0, 6, 12, 18].map((y) => (
            <ellipse
              key={y}
              cy={y}
              rx={Math.sqrt(576 - y * y)}
              ry={(24 - Math.abs(y)) * 0.17}
            />
          ))}
          {[6, 13, 19, 23].map((x) => (
            <ellipse key={x} rx={x} ry="24" />
          ))}
        </svg>
      )}
    </span>
  )
}

function turn(dx: number, dy: number) {
  lab.yaw += dx
  lab.pitch = Math.max(-1.69, Math.min(1.46, lab.pitch + dy))
  analysis.invalidate()
}
export function MaterialLab() {
  const panel = useRef<HTMLElement>(null)
  const drag = useRef({ id: -1, x: 0, y: 0 })
  const [index, setIndex] = useState(0)
  const [zoom, setZoom] = useState(100)
  const [texture, setTexture] = useState<'ready' | 'loading' | 'error'>(
    'loading',
  )
  const current = finishes[index]
  useLayoutEffect(() => {
    lab.panel = panel.current
    lab.textureStatus = setTexture
    return () => {
      lab.panel = null
      lab.textureStatus = () => {}
    }
  }, [])
  function select(i: number) {
    if (i === 4 && texture === 'error') {
      setTexture('loading')
      lab.loadTexture()
    }
    setIndex(i)
    lab.mode = i
    analysis.invalidate()
  }
  function magnify(percent: number) {
    setZoom(percent)
    lab.zoom = percent / 100
    analysis.invalidate()
  }
  function reset() {
    lab.yaw = lab.pitch = 0
    magnify(100)
    select(0)
  }
  function move(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current
    if (d.id !== e.pointerId || !e.currentTarget.hasPointerCapture(e.pointerId))
      return
    const scale = 5 / Math.max(300, Math.min(innerHeight, innerWidth))
    turn((e.clientX - d.x) * scale, (e.clientY - d.y) * scale)
    d.x = e.clientX
    d.y = e.clientY
  }
  const unavailable = index === 4 && texture !== 'ready'
  return (
    <section
      ref={panel}
      className="material-lab"
      data-close={zoom > 110 || undefined}
      inert
      aria-label="Material Lab"
      style={{ '--finish': current.accent } as CSSProperties}
    >
      <div className="bench-top">
        <div>
          <svg
            aria-label="Nike"
            role="img"
            className="swoosh"
            viewBox="0 0 72 27"
          >
            <path
              fill="currentColor"
              d="M72 0 19.3 22.75C13.55 25.22 6.03 28.1 1.96 23.2-2.22 18.16 1.52 9.02 9.74.55 5.78 7.79 7.59 14.17 16.65 13.2Z"
            />
          </svg>
          <span>Material Lab</span>
        </div>
        <div className="bench-id">
          Object_001 <b>/</b> Air Max Plus
        </div>
        <span>
          <em>06</em> / 07
        </span>
      </div>
      <h2 aria-label="Reprogram your reality">
        Reprogram
        <br />
        your reality<span>.</span>
      </h2>
      <div
        className="lab-view"
        tabIndex={0}
        role="group"
        aria-label="Rotate shoe using drag or arrow keys. Home resets the view."
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
        }}
        onPointerMove={move}
        onLostPointerCapture={() => (drag.current.id = -1)}
        onKeyDown={(e) => {
          if (e.key === 'Home') {
            lab.yaw = lab.pitch = 0
            magnify(100)
            e.preventDefault()
            return
          }
          if (!e.key.startsWith('Arrow')) return
          e.preventDefault()
          turn(
            e.key === 'ArrowRight' ? 0.2 : e.key === 'ArrowLeft' ? -0.2 : 0,
            e.key === 'ArrowDown' ? 0.2 : e.key === 'ArrowUp' ? -0.2 : 0,
          )
        }}
      >
        <i />
        <i />
        <i />
        <i />
      </div>
      <div className="finish-info" aria-live="polite">
        <div>
          <i /> <span>{current.name}</span> <b>/</b>{' '}
          <span>
            {unavailable
              ? texture === 'error'
                ? 'Offline'
                : 'Loading'
              : 'Active'}
          </span>
        </div>
        <p>
          {unavailable
            ? texture === 'error'
              ? 'Texture unavailable. Select Original to retry.'
              : 'Loading original texture…'
            : current.description}
        </p>
      </div>
      <div className="bench-tools">
        <button
          type="button"
          className="lab-reset"
          onClick={reset}
          aria-label="Reset material and view"
        >
          <svg
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
          >
            <path d="M3 9a7 7 0 1 1 1.3 5M3 3v6h6" />
          </svg>
          Reset
        </button>
        <div className="lab-drag">
          <svg
            viewBox="0 0 28 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
          >
            <path d="M11 12C-5 11 0 4 14 4s18 7 1 8m4-4-4 4 4 3" />
          </svg>{' '}
          Drag to rotate
        </div>
        <div className="lab-zoom">
          <button
            type="button"
            aria-label="Zoom out"
            disabled={zoom <= 80}
            onClick={() => magnify(zoom - 10)}
          >
            −
          </button>
          <output aria-label="Zoom">{zoom}%</output>
          <button
            type="button"
            aria-label="Zoom in"
            disabled={zoom >= 130}
            onClick={() => magnify(zoom + 10)}
          >
            +
          </button>
        </div>
      </div>
      <div
        className="finish-selector"
        role="group"
        aria-label="Choose material"
      >
        {finishes.map((m, i) => (
          <button
            type="button"
            key={m.name}
            aria-label={m.name}
            aria-pressed={i === index}
            onClick={() => select(i)}
            onKeyDown={(e) => {
              const step =
                e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
              if (!step) return
              e.preventDefault()
              const next = (i + step + finishes.length) % finishes.length
              ;(
                e.currentTarget.parentElement!.children[
                  next
                ] as HTMLButtonElement
              ).focus()
              select(next)
            }}
          >
            <Sample index={i} />
            <span>
              <small>0{i + 1}</small>
              {m.name}
            </span>
          </button>
        ))}
      </div>
    </section>
  )
}
