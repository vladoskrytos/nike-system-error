import { useLayoutEffect, useRef } from 'react'
import { analysis } from '../store/analysis'
import '../styles/analysis.css'

export function Analysis() {
  const ref = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    analysis.panel = ref.current
    return () => {
      analysis.panel = null
    }
  }, [])
  return (
    <section
      ref={ref}
      className="lab"
      aria-label="Object analysis"
      aria-hidden="true"
    >
      <div className="lab-head">
        <div className="lab-id">
          <i /> Object_001
        </div>
        <h2>
          Object
          <br />
          Analysis
        </h2>
      </div>
      <div className="lab-state">
        <span className="lab-pulse" /> <span data-state>Scan initiated</span>
      </div>
      <div className="lab-ruler" aria-hidden="true" />
      <div className="lab-ruler opposite" aria-hidden="true" />
      {[0, 1].map((i) => (
        <div key={i} className={'callout callout-' + i}>
          <svg width="100%" height="100%" aria-hidden="true">
            <path />
            <g>
              <circle r="9" />
              <circle r="3" />
            </g>
          </svg>
          <div className="label">
            <b />
            <span />
          </div>
        </div>
      ))}
      <div className="alarm">
        <span>Material: Unknown</span>
        <strong>Anomaly detected</strong>
      </div>
      <div className="scan-console">
        <div className="scan-meta">
          <span>Scan progress</span>
          <span className="scan-number">000%</span>
        </div>
        <div className="scan-track">
          <i />
        </div>
        <div className="scan-index">
          <em>03</em> / 07
        </div>
      </div>
    </section>
  )
}
