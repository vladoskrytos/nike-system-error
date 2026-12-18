import type { BootResources } from '../store/boot'
import { Canvas } from '@react-three/fiber'
import { Component, Suspense, useState, useEffect, type ReactNode } from 'react'
import { Studio } from '../scenes/Studio'
import { profiles, SceneContext } from '../store/scene'

function Failure({ resources }: { resources: BootResources }) {
  useEffect(resources.fail, [resources])
  return (
    <p lang="ru" role="alert">
      Не удалось открыть 3D-сцену. Проверьте поддержку WebGL 2 и загрузку
      модели. <a href="./">Повторить</a>
    </p>
  )
}
class Boundary extends Component<{
  children: ReactNode
  resources: BootResources
}> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <Failure resources={this.props.resources} />
    ) : (
      this.props.children
    )
  }
}
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const mobile = matchMedia('(pointer:coarse)').matches
const memory =
  (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8
const cores = navigator.hardwareConcurrency || 4
const profile =
  cores <= 2 || memory <= 2 || (mobile && cores <= 4)
    ? profiles.low
    : mobile || cores <= 4 || memory <= 4
      ? profiles.compact
      : profiles.high
export function Stage({ resources }: { resources: BootResources }) {
  // Limit the backing buffer on high-density monitors, preserving native QHD.
  const pixelRatio = () =>
    Math.min(
      profile.dpr,
      Math.sqrt(4_000_000 / Math.max(1, innerWidth * innerHeight)),
    )
  const [cap, setCap] = useState(pixelRatio)
  const [lost, setLost] = useState(false)
  const [active, setActive] = useState(!document.hidden)
  const [reduced, setReduced] = useState(motion.matches)
  useEffect(() => {
    const update = () => setActive(!document.hidden)
    const resize = () => setCap(pixelRatio())
    window.addEventListener('resize', resize)
    const change = () => setReduced(motion.matches)
    document.addEventListener('visibilitychange', update)
    motion.addEventListener('change', change)
    return () => {
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', update)
      motion.removeEventListener('change', change)
    }
  }, [])
  if (lost) return <Failure resources={resources} />
  return (
    <Boundary resources={resources}>
      <Canvas
        camera={{ position: [0, 0, 7], fov: 30, near: 0.1, far: 30 }}
        dpr={[Math.min(1, cap), cap]}
        gl={{ antialias: profile.antialias, alpha: true }}
        onCreated={({ gl }) => {
          resources.engine()
          gl.domElement.addEventListener(
            'webglcontextlost',
            () => setLost(true),
            { once: true },
          )
        }}
        frameloop={active ? 'demand' : 'never'}
        fallback="WebGL 2 недоступен"
      >
        <SceneContext.Provider value={{ profile, reduced, active }}>
          <Suspense fallback={null}>
            <Studio resources={resources} />
          </Suspense>
        </SceneContext.Provider>
      </Canvas>
    </Boundary>
  )
}
