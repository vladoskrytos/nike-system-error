import { analysis } from '../store/analysis'
import { useFrame, useThree } from '@react-three/fiber'
import { useContext, useEffect, useRef } from 'react'
import { Group, MathUtils } from 'three'
import { SceneContext } from '../store/scene'

export function useInspection() {
  const group = useRef<Group>(null)
  const { gl, invalidate } = useThree()
  const { reduced } = useContext(SceneContext)
  const state = useRef({
    pitch: 0,
    yaw: 0,
    x: 0,
    y: 0,
    t: 0,
    rx: 0.07,
    ry: 0.11,
  })
  useEffect(() => {
    const canvas = gl.domElement,
      s = state.current
    let id = -1,
      x = 0,
      y = 0
    canvas.tabIndex = 0
    canvas.setAttribute(
      'aria-label',
      'Вращение перетаскиванием или стрелками. Home возвращает исходный ракурс.',
    )
    function down(e: PointerEvent) {
      if (
        analysis.target ||
        analysis.progress ||
        !e.isPrimary ||
        e.button !== 0
      )
        return
      id = e.pointerId
      canvas.setPointerCapture(id)
      x = e.clientX
      y = e.clientY
    }
    function move(e: PointerEvent) {
      if (analysis.target || analysis.progress) {
        id = -1
        return
      }
      if (id === e.pointerId) {
        const scale =
          5 / Math.max(320, Math.min(canvas.clientHeight, canvas.clientWidth))
        s.yaw += (e.clientX - x) * scale
        s.pitch = MathUtils.clamp(
          s.pitch + (e.clientY - y) * scale,
          -1.55,
          1.55,
        )
        x = e.clientX
        y = e.clientY
      } else if (id === -1 && e.pointerType === 'mouse') {
        s.x = e.offsetX / canvas.clientWidth - 0.5
        s.y = e.offsetY / canvas.clientHeight - 0.5
      }
      invalidate()
    }
    function end(e: PointerEvent) {
      if (e.pointerId === id) id = -1
    }
    function leave() {
      if (analysis.progress && !s.x && !s.y) return
      s.x = s.y = 0
      invalidate()
    }
    function reset() {
      s.pitch = s.yaw = 0
      leave()
    }
    function key(e: KeyboardEvent) {
      if (analysis.target || analysis.progress) return
      if (e.key === 'Home') reset()
      if (e.key.startsWith('Arrow')) e.preventDefault()
      if (e.key === 'ArrowLeft') s.yaw -= 0.2
      if (e.key === 'ArrowRight') s.yaw += 0.2
      if (e.key === 'ArrowUp') s.pitch -= 0.2
      if (e.key === 'ArrowDown') s.pitch += 0.2
      s.pitch = MathUtils.clamp(s.pitch, -1.55, 1.55)
      invalidate()
    }
    const controller = new AbortController(),
      { signal } = controller
    canvas.addEventListener('pointerdown', down, { signal })
    canvas.addEventListener('pointermove', move, { signal })
    canvas.addEventListener('lostpointercapture', end, { signal })
    canvas.addEventListener('pointerleave', leave, { signal })
    canvas.addEventListener('resetview', reset, { signal })
    canvas.addEventListener('dblclick', reset, { signal })
    canvas.addEventListener('keydown', key, { signal })
    return () => controller.abort()
  }, [gl, invalidate])
  useFrame((_, dt) => {
    const g = group.current,
      s = state.current
    // Only the hero and the first camera blend need an idle animation.
    if (!g || (analysis.progress >= 0.14 && analysis.target >= 0.14)) return
    if (!reduced && analysis.hero) invalidate()
    const step = dt > 0.1 ? 1 / 60 : Math.min(dt, 0.05)
    s.t += step
    const t = reduced ? 0 : s.t
    const pitch = s.pitch + 0.07 + (reduced ? 0 : s.y * 0.18)
    const yaw =
      s.yaw + 0.11 + (reduced ? 0 : s.x * 0.32) + Math.sin(t * 0.54) * 0.04
    const blend = reduced ? 1 : 1 - Math.exp(-10 * step)
    s.rx += (pitch - s.rx) * blend
    s.ry += (yaw - s.ry) * blend
    // Pitch around the local axis so yaw never rolls the shoe vertically.
    g.rotation.set(s.rx, s.ry, 0, 'YXZ')
    const endOn = Math.sin(g.rotation.y) ** 2
    g.scale.setScalar(1 - 0.18 * endOn)
    g.position.y = Math.sin(t * 1.1) * 0.054
  }, -1)
  return group
}
