import { useLayoutEffect, useRef } from 'react'
import { runBoot } from '../animations/boot'
import type { BootResources, Entrance } from '../store/boot'
import '../styles/boot.css'

const log = [
  'INITIALIZING WEBGL ENGINE...',
  'LOADING OBJECT_001...',
  'ANALYZING MATERIAL...',
  'ESTABLISHING CONNECTION...',
  'UNKNOWN MATERIAL DETECTED',
]

type Props = {
  resources: BootResources
  enter: (mode: Entrance) => void
  finish: (done: boolean) => void
}

export function SystemBoot({ resources, enter, finish }: Props) {
  const root = useRef<HTMLElement>(null)
  useLayoutEffect(
    () => runBoot(root.current!, resources, enter, () => finish(true)),
    [resources, enter, finish],
  )
  return (
    <section
      ref={root}
      className="boot"
      aria-label="System initialization"
      lang="en"
    >
      <div className="boot-screen">
        <div className="boot-head">
          <span>System initialization</span>
          <span>Boot_sequence_001</span>
        </div>
        <div className="boot-target" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </div>
        <div className="boot-count" aria-hidden="true">
          <span>0</span>
          <sup>%</sup>
        </div>
        <div className="boot-fault">
          <div className="fault-type" data-text="System error">
            System error
          </div>
          <div className="fault-caption">Reality check failed</div>
        </div>
        <div className="boot-console">
          <ol>
            {log.map((text, i) => (
              <li key={text}>
                <span>0{i + 1}</span>
                {text}
              </li>
            ))}
          </ol>
          <div
            className="boot-track"
            role="progressbar"
            aria-label="Scene preparation"
            aria-valuenow={0}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div />
          </div>
          <div className="boot-scale" aria-hidden="true">
            <span>000</span>
            <i />
            <span>100</span>
          </div>
        </div>
      </div>
      <div className="boot-bands" aria-hidden="true" />
      <button className="boot-skip" type="button">
        Skip intro <span aria-hidden="true">↗</span>
      </button>
      <div className="boot-retry" lang="ru" hidden>
        <div role="alert">
          Не удалось загрузить сцену. Проверьте соединение и поддержку WebGL 2.
        </div>
        <a href="./">Повторить</a>
      </div>
    </section>
  )
}
