import { useLayoutEffect, useRef } from 'react'
import { ease } from '../store/analysis'
import '../styles/corruption.css'

const stages = [
  ['System instability', 'Physical state: Unstable'],
  ['Geometry failure', 'Material integrity lost'],
  ['Particle conversion', 'Converting matter to data'],
  ['Reality collapse', 'Physical state: Unstable'],
  ['Reality collapsed', 'Material integrity lost'],
]
let panel: HTMLElement | null = null

export function CorruptionHUD() {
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
      className="corrupted"
      aria-label="Reality corrupted"
      aria-hidden="true"
    >
      <div className="fault-meta">
        <span>
          <i /> Critical system error
        </span>
        <span>
          <em>04</em> / 07
        </span>
      </div>
      <h2>
        <span data-copy="Reality">Reality</span>{' '}
        <span data-copy="Corrupted">Corrupted</span>
      </h2>
      <div className="fault-phase">
        <div className="phase-code" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </div>
        <strong data-phase />
        <span data-report />
      </div>
      <div className="fracture-cross" aria-hidden="true" />
      <div className="integrity">
        <span>Object integrity</span>
        <div className="integrity-track">
          <i />
        </div>
        <output aria-live="off">100%</output>
      </div>
    </section>
  )
}

export function corruptionDisplay() {
  const root = panel!
  const phase = root.querySelector<HTMLElement>('[data-phase]')!
  const report = root.querySelector<HTMLElement>('[data-report]')!
  const fill = root.querySelector<HTMLElement>('.integrity-track i')!
  const value = root.querySelector('output')!
  const segments = root.querySelectorAll<HTMLElement>('.phase-code i')
  let previous = -1,
    stage = -1,
    reducedBefore = false
  let lastRestore = 0
  return (p: number, reduced: boolean, restore: number) => {
    restore = Math.min(restore, 0.065)
    if (previous === p && reducedBefore === reduced && lastRestore === restore)
      return
    lastRestore = restore
    previous = p
    reducedBefore = reduced
    const alpha = ease(p, 0.026, 0.097) * (1 - ease(restore, 0, 0.065))
    root.style.opacity = String(alpha)
    if (alpha < 0.1 !== (root.getAttribute('aria-hidden') === 'true'))
      root.setAttribute('aria-hidden', String(alpha < 0.1))
    root.style.setProperty('--shift', reduced ? '0px' : (1 - alpha) * 7 + 'vw')
    const next = p < 0.2 ? 0 : p < 0.4 ? 1 : p < 0.65 ? 2 : p < 0.976 ? 3 : 4
    if (next !== stage) {
      stage = next
      phase.textContent = stages[next][0]
      report.textContent = stages[next][1]
      segments.forEach((s, i) => s.classList.toggle('filled', i <= stage))
    }
    const percent = Math.round((1 - p) * 100) + '%'
    if (value.textContent !== percent) value.textContent = percent
    fill.style.transform = 'scaleX(' + (1 - p) + ')'
    const tear = reduced ? 0 : ease(p, 0.032, 0.17) * (1 - ease(p, 0.17, 0.4))
    root.style.setProperty(
      '--tear',
      tear * Math.sin(p * 82) * 0.15 + 0.036 + 'em',
    )
  }
}
