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
      aria-labelledby="ascension-title"
    >
      <div className="final-head">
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
        <span>System status: <b>Complete</b></span>
        <span>Material integrity: <b>100%</b></span>
      </div>
      <div className="final-copy">
        <h2 className="reveal-title" id="ascension-title">
          <span>Beyond</span>{' '}
          <span>The</span>{' '}
          <span>Ordinary<em>.</em></span>
        </h2>
        <div className="final-message">The future is reconstructed.</div>
      </div>
      <div className="final-end">
        <button disabled type="button">
          <svg
            viewBox="0 0 20 20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            aria-hidden="true"
          >
            <path d="M3 9a7 7 0 1 1 1.3 5M3 3v6h6" />
          </svg>
          Replay Experience
        </button>
      </div>
      <footer className="final-footer">
        <span>An experimental digital experience.</span>
        <span>Independent concept. Not affiliated with Nike.</span>
      </footer>
    </section>
  )
}
