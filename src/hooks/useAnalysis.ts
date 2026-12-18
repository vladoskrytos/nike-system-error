import { useFrame, useThree } from '@react-three/fiber'
import {
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  type RefObject,
} from 'react'
import {
  Euler,
  MathUtils,
  Quaternion,
  Vector3,
  type Mesh,
  type Group,
} from 'three'
import { analysis, ease, scanAt } from '../store/analysis'
import { SceneContext } from '../store/scene'
import { getPose, makeDisplay } from '../animations/analysis'
import type { ScanUniforms } from '../materials/scanner'

export function useAnalysis(
  ref: RefObject<Group | null>,
  mesh: Mesh,
  rig: Group,
  uniforms: ScanUniforms,
  length: number,
  applyCorruption: ReturnType<
    typeof import('../scenes/RealityCorrupted').useRealityCorrupted
  >,
) {
  const { reduced, active } = useContext(SceneContext)
  const invalidate = useThree((s) => s.invalidate)
  const state = useMemo(
    () => ({
      rotation: new Quaternion(),
      angles: new Euler(),
      focus: new Vector3(),
      pose: [] as number[],
      burst: 0,
    }),
    [],
  )
  const display = useRef<ReturnType<typeof makeDisplay> | null>(null)
  useLayoutEffect(() => {
    analysis.invalidate = invalidate
    invalidate()
    return () => {
      analysis.invalidate = () => {}
    }
  }, [invalidate, reduced, active])
  useFrame(({ camera, size }, dt) => {
    const group = ref.current
    if (!group || !analysis.hero || !analysis.panel) return
    const prev = analysis.progress,
      goal = analysis.target
    if (prev === 0 && goal === 0) return
    // A sleeping canvas can report seconds since the last frame.
    const step = dt > 0.1 ? 1 / 60 : Math.min(0.05, dt)
    // Bound jumps from fast wheel gestures, Home/End and native touch scrolling.
    const delta = goal - prev
    const progress = (analysis.progress =
      reduced || Math.abs(delta) < 0.00015
        ? goal
        : prev +
          MathUtils.clamp(
            delta * (1 - Math.exp(-17 * step)),
            -step * 0.78,
            step * 0.78,
          ))
    const p = Math.min(1, progress)
    // Remove subtraction noise at the exact 20%, 40% and 65% boundaries.
    const collapse = MathUtils.clamp(
      Math.round((progress - 1) * 1e7) / 1e7,
      0,
      1,
    )
    const restore = MathUtils.clamp(
      Math.round((progress - 2) * 1e7) / 1e7,
      0,
      1,
    )
    const mix = ease(p, 0, 0.14)
    const mobile = size.width <= size.height
    const pose = state.pose
    getPose(p, pose)
    applyCorruption(
      collapse,
      restore,
      step,
      pose,
      size.width,
      size.height,
      length,
    )
    const motion = reduced ? 0.14 : 1
    const zoom = reduced ? 0.24 : mobile ? 0.8 : 1
    state.angles.set(
      pose[6] * motion,
      pose[7] * motion,
      pose[8] * motion,
      'YXZ',
    )
    group.quaternion.slerp(state.rotation.setFromEuler(state.angles), mix)
    group.position.y *= 1 - mix
    group.scale.lerp(state.focus.setScalar(1), mix)
    const wideShot = mix * (1 - ease(p, 0.155, 0.33) + ease(p, 0.715, 0.89))
    camera.position.set(
      pose[2] * motion,
      pose[3] * motion,
      7 +
        (pose[1] - 7) * zoom +
        (mobile ? 1.1 * wideShot : 0) +
        (reduced
          ? ease(collapse, 0.65, 0.95) *
            (1 - ease(restore, 0, 0.5)) *
            (mobile ? 3.5 : 2.55)
          : 0),
    )
    state.focus.set(
      pose[4] * length * zoom + (mobile ? 0.052 * wideShot * length : 0),
      pose[5] * length * zoom,
      0,
    )
    camera.lookAt(state.focus)
    camera.updateMatrixWorld()
    if (progress <= 1.065) mesh.updateWorldMatrix(true, false)
    const scan = scanAt(p)
    const strength = ease(scan, 0, 0.085) * (1 - ease(scan, 0.93, 1))
    uniforms.uStrength.value = strength * (reduced ? 0.65 : 1)
    uniforms.uSweep.value = 1.07 - 2.14 * scan
    if (!collapse) rig.visible = strength > 0.001
    if (prev < 0.937 && p >= 0.937 && !reduced) state.burst = 0.26
    if (p < 0.922 || reduced || collapse > 0) state.burst = 0
    state.burst = Math.max(0, state.burst - step)
    if (progress !== goal || state.burst > 0 || (!reduced && progress < 0.14))
      invalidate()
    uniforms.uFault.value =
      Math.sin(state.burst * 12) * (0.7 + 0.3 * Math.cos(state.burst * 61))
    display.current ??= makeDisplay()
    display.current(
      progress,
      mesh,
      camera,
      size.width,
      size.height,
      reduced,
      state.burst > 0,
    )
  })
}
