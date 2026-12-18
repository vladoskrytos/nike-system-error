import { ReconstructionHUD } from './ReconstructionHUD'
import { FinalReveal } from './FinalReveal'
import { MaterialLab } from './MaterialLab'
import { CorruptionHUD } from './CorruptionHUD'
import { connectScroll } from '../animations/scroll'
import { Analysis } from './Analysis'
import type { BootResources, Entrance } from '../store/boot'
import { lazy, Suspense, useLayoutEffect, useRef } from 'react'

import { animateHero } from '../animations/hero'
import '../styles/hero.css'

// Avoid downloading the 3D runtime when WebGL is unavailable.
const Stage = lazy(() =>
  import('../components/Stage')
    .then(({ Stage }) => ({ default: Stage }))
    .catch(() => ({
      default: function Missing({ resources }: { resources: BootResources }) {
        useLayoutEffect(resources.fail, [resources])
        return <></>
      },
    })),
)

function Word({ name }: { name: 'SYSTEM' | 'ERROR' }) {
  const first = name === 'SYSTEM'
  return (
    <div className={first ? 'word system' : 'word error'}>
      {['face', 'slice', 'split'].map((layer) => (
        <svg
          key={layer}
          className={layer}
          viewBox={first ? '30 0 4170 760' : '60 0 3530 760'}
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <text x="0" y="720">
            {name}
          </text>
        </svg>
      ))}
    </div>
  )
}

function Header() {
  return (
    <header className="masthead">
      <svg className="swoosh" viewBox="0 0 72 27" role="img" aria-label="Nike">
        <path
          fill="currentColor"
          d="M72 0 19.3 22.75C13.55 25.22 6.03 28.1 1.96 23.2-2.22 18.16 1.52 9.02 9.74.55 5.78 7.79 7.59 14.17 16.65 13.2Z"
        />
      </svg>
      <div className="caption">Experimental digital experience</div>
      <div className="online">System online</div>
    </header>
  )
}

function Telemetry() {
  return (
    <>
      <div className="readout object">
        <span className="square" />
        Object_001 <span>/</span> Detected
      </div>
      <div className="readout axis" aria-hidden="true">
        <i />
        <b />
        <i />
      </div>
      <div className="readout stats">
        <div>
          Reality status: <strong>Unstable</strong>
        </div>
        <div>
          Material: <em>Unknown</em>
        </div>
      </div>
      <div className="readout index">
        <span>01</span> / 07
        <div className="segments" aria-hidden="true" />
      </div>
      <footer>
        <div className="readout barcode" aria-hidden="true" />
        <div className="readout prompt">
          <svg
            width="12"
            height="18"
            viewBox="0 0 12 18"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M6 0v16m-5-5 5 5 5-5"
              stroke="currentColor"
              strokeWidth="1.5"
            />
          </svg>
          Scroll to reconstruct
        </div>
        <div className="readout signal">
          Signal: <em>Active</em>
          <span aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
        </div>
      </footer>
    </>
  )
}

export function Hero({
  resources,
  entrance,
  blocked,
}: {
  resources: BootResources
  entrance: Entrance
  blocked: boolean
}) {
  const hero = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    if (!blocked) return connectScroll(hero.current!)
  }, [blocked])
  useLayoutEffect(() => {
    if (entrance === 'reveal' || entrance === 'instant')
      return animateHero(hero.current!, entrance === 'reveal')
  }, [entrance])
  return (
    <section
      inert={blocked}
      data-booting={entrance === 'waiting' || undefined}
      ref={hero}
      className="hero"
      lang="en"
      aria-label="Object detected"
    >
      <div className="hero-ui">
        <Header />
      </div>
      <h1 aria-label="System Error">
        <Word name="SYSTEM" />
        <Word name="ERROR" />
      </h1>
      <div className="lab-light" aria-hidden="true" />
      <div className="stage">
        <Suspense fallback={null}>
          <Stage resources={resources} />
        </Suspense>
      </div>
      <div className="hero-ui">
        <div className="readout rail left" aria-hidden="true" />
        <div className="readout rail right" aria-hidden="true" />
        <Telemetry />
      </div>
      <Analysis />
      <CorruptionHUD />
      <ReconstructionHUD />
      <MaterialLab />
      <FinalReveal />
    </section>
  )
}
