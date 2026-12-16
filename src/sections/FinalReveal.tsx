import { useLayoutEffect, useRef } from 'react'
import { connectFinale } from '../animations/finale'
import '../styles/finale.css'

export function FinalReveal() {
  const ref = useRef<HTMLElement>(null)
  useLayoutEffect(() => connectFinale(ref.current!), [])
  return (
    <section
      ref={ref}
      className="finale"
      aria-hidden="true"
      aria-label="Final reveal"
    >
      <div className="reboot">
        <div>
          <h2>System Reboot</h2>
          <output aria-live="off">0%</output>
          <i />
        </div>
      </div>
      <div className="final-meta final-head">
        <svg
          className="swoosh"
          aria-label="Nike"
          role="img"
          viewBox="0 0 72 27"
        >
          <path
            fill="currentColor"
            d="M72 0 19.3 22.75C13.55 25.22 6.03 28.1 1.96 23.2-2.22 18.16 1.52 9.02 9.74.55 5.78 7.79 7.59 14.17 16.65 13.2Z"
          />
        </svg>
        <span>System Online</span>
        <em>07 / 07</em>
      </div>
      <h2 className="reveal-title">
        Beyond <span>Reality</span>
      </h2>
      <div className="final-meta final-status">
        <span>Integrity 100%</span>
        <span>Reconstruction Complete</span>
      </div>
      <div className="final-end">
        <div>Reality Redefined</div>
        <button disabled type="button">
          <svg
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
          >
            <path d="M3 9a7 7 0 1 1 1.3 5M3 3v6h6" />
          </svg>
          Restart Experience
        </button>
        <footer>Independent concept. Not affiliated with Nike.</footer>
      </div>
    </section>
  )
}
