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
const profile = matchMedia('(pointer:coarse)').matches
  ? profiles.compact
  : profiles.high
function supportsWebGL() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  } catch {
    return false
  }
}
const supported = supportsWebGL()
export function Stage({ resources }: { resources: BootResources }) {
  const [lost, setLost] = useState(false)
  const [active, setActive] = useState(!document.hidden)
  const [reduced, setReduced] = useState(motion.matches)
  useEffect(() => {
    const update = () => setActive(!document.hidden)
    const change = () => setReduced(motion.matches)
    document.addEventListener('visibilitychange', update)
    motion.addEventListener('change', change)
    return () => {
      document.removeEventListener('visibilitychange', update)
      motion.removeEventListener('change', change)
    }
  }, [])
  if (lost || !supported) return <Failure resources={resources} />
  return (
    <Boundary resources={resources}>
      <Canvas
        camera={{ position: [0, 0, 7], fov: 30, near: 0.1, far: 30 }}
        dpr={[1, profile.dpr]}
        gl={{ antialias: profile.antialias, alpha: true }}
        onCreated={({ gl }) => {
          resources.engine()
          gl.domElement.addEventListener(
            'webglcontextlost',
            () => setLost(true),
            { once: true },
          )
        }}
        frameloop={!active ? 'never' : reduced ? 'demand' : 'always'}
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
