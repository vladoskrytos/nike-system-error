import { useLayoutEffect, useRef } from 'react'
import { ease } from '../store/analysis'
import '../styles/reconstruction.css'

const phases = [
  ['Particle attraction', 'Field synchronized'],
  ['Form alignment', 'Restoring geometry'],
  ['Liquid metal', 'Surface fusion'],
  ['Solidification', 'Locking structure'],
  ['Reconstruction complete', 'Chrome stabilized'],
]
let panel: HTMLElement | null = null

export function ReconstructionHUD() {
  const ref = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    panel = ref.current
    return () => {
      panel = null
    }
  }, [])
  return (
    <section
      ref={ref}
      className="rebuild"
      aria-label="Material reconstruction"
      aria-hidden="true"
    >
      <div className="rebuild-header">
        <span>
          <i /> Object_001 <b>/</b> Rebuild sequence
        </span>
        <span>
          <em>05</em> / 07
        </span>
      </div>
      <h2>
        Material
        <br />
        <span>Reconstruction</span>
      </h2>
      <div className="rebuild-readout">
        <span>Integrity:</span>
        <output aria-live="off">0%</output>
      </div>
      <div className="rebuild-status">
        <div className="rebuild-bars" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </div>
        <strong />
        <span />
      </div>
      <div className="rebuild-scale" aria-hidden="true">
        <i />
      </div>
    </section>
  )
}

export function reconstructionDisplay() {
  const root = panel!
  const value = root.querySelector('output')!
  const bar = root.querySelector<HTMLElement>('.rebuild-scale i')!
  const label = root.querySelector('strong')!
  const detail = root.querySelector<HTMLElement>('.rebuild-status span')!
  const bars = root.querySelectorAll('.rebuild-bars i')
  let previous = -1,
    phase = -1,
    reducedBefore = false
  return (r: number, reduced: boolean) => {
    if (previous === r && reduced === reducedBefore) return
    reducedBefore = reduced
    previous = r
    const alpha = ease(r, 0.02, 0.095)
    root.style.setProperty('--rebuild-alpha', String(alpha))
    root.setAttribute('aria-hidden', String(alpha < 0.1))
    root.style.setProperty(
      '--arrival',
      reduced ? '0px' : (1 - alpha) * 26 + 'px',
    )
    const percent = r === 1 ? 100 : Math.min(99, Math.round(r * 100))
    const text = percent + '%'
    if (value.textContent !== text) value.textContent = text
    bar.style.transform = 'scaleX(' + r + ')'
    const next =
      percent < 25
        ? 0
        : percent < 50
          ? 1
          : percent < 80
            ? 2
            : percent < 100
              ? 3
              : 4
    if (phase === next) return
    phase = next
    label.textContent = phases[phase][0]
    detail.textContent = phases[phase][1]
    bars.forEach((b, i) => b.classList.toggle('on', i <= phase))
  }
}
