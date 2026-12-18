import { reconstructPose } from './MaterialReconstruction'
import { reconstructionDisplay } from '../sections/ReconstructionHUD'
import liquid from '../shaders/liquid.glsl?raw'
import attraction from '../shaders/attraction.glsl?raw'
import { useContext, useLayoutEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  AdditiveBlending,
  MathUtils,
  Points,
  ShaderMaterial,
  Vector2,
  Vector3,
  type Mesh,
  type Group,
  type MeshStandardMaterial,
} from 'three'
import { SceneContext } from '../store/scene'
import { analysis, ease, finaleStart } from '../store/analysis'
import { sampleSurface } from '../utils/sampleSurface'
import type { ScanUniforms } from '../materials/scanner'
import fracture from '../shaders/fracture.glsl?raw'
import vertex from '../shaders/particles.vert.glsl?raw'
import fragment from '../shaders/particles.frag.glsl?raw'
import { corruptionDisplay } from '../sections/CorruptionHUD'

const budgets = { ultra: 100000, high: 50000, medium: 20000, low: 8000 }
function chooseBudget(compact: boolean) {
  const cores = navigator.hardwareConcurrency || 4
  const memory =
    (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8
  if (cores <= 2 || memory <= 2 || (compact && cores <= 4)) return budgets.low
  if (compact || cores <= 4 || memory <= 4) return budgets.medium
  if (cores >= 8 && innerWidth * innerHeight >= 1800000) return budgets.ultra
  return budgets.high
}

// All four effects share one progress value. No time-based drift: at p=1
// aTarget contains the precise local coordinates held for reconstruction.
export function useRealityCorrupted(
  mesh: Mesh,
  surface: MeshStandardMaterial,
  overlay: { rig: Group; plane: Mesh },
  uniforms: ScanUniforms,
) {
  const { profile, reduced } = useContext(SceneContext)
  const { gl, invalidate } = useThree()
  const cloud = useMemo(() => {
    const count = chooseBudget(profile.radiance <= 512)
    const geometry = sampleSurface(mesh.geometry, count)
    const values = {
      ...uniforms,
      uMask: { value: surface.roughnessMap },
      uPointer: { value: new Vector3(0, 0, 0) },
      uViewport: { value: new Vector2(1, 1) },
      uPixelScale: { value: 1 },
      uDrift: { value: 0 },
    }
    const material = new ShaderMaterial({
      uniforms: values,
      defines: count <= budgets.medium ? { COMPACT: 1 } : {},
      vertexShader:
        fracture + liquid + vertex.replace('#include <attraction>', attraction),
      fragmentShader: fragment,
      blending: AdditiveBlending,
      transparent: true,
      depthWrite: false,
    })
    const points = new Points(geometry, material)
    points.name = 'Matter / OBJECT_001'
    points.frustumCulled = false
    // Upload the static attributes and prime the GPU during the first boot frame.
    // At uBreak=0 the single warm-up point has zero opacity.
    geometry.setDrawRange(0, 1)
    points.onAfterRender = () => {
      points.visible = false
      geometry.setDrawRange(0, count)
      points.onAfterRender = () => {}
    }
    points.renderOrder = 2
    return {
      points,
      values,
      count,
      samples: 0,
      slow: 0,
      locked: false,
      aim: new Vector3(),
      input: new Vector3(),
      hud: null as ReturnType<typeof corruptionDisplay> | null,
      restoreHUD: null as ReturnType<typeof reconstructionDisplay> | null,
    }
  }, [mesh, profile, surface, uniforms])

  // Measure sustained slow frames before the transition. Lock the prefix
  // on entry, so reversing or replaying never changes particle identities.
  useFrame((_, dt) => {
    if (cloud.locked || !analysis.hero) return
    if (analysis.progress >= 1 || cloud.samples >= 60) {
      if (cloud.samples >= 36 && cloud.slow > cloud.samples * 0.6) {
        cloud.count =
          cloud.count === budgets.ultra
            ? budgets.high
            : cloud.count === budgets.high
              ? budgets.medium
              : budgets.low
        cloud.points.geometry.setDrawRange(0, cloud.count)
      }
      cloud.locked = true
      return
    }
    if (!reduced && dt > 0 && dt < 0.25) {
      cloud.samples++
      if (dt > 1 / 30) cloud.slow++
    }
  })
  useLayoutEffect(() => {
    mesh.add(cloud.points)
    return () => {
      mesh.remove(cloud.points)
      cloud.points.geometry.dispose()
      cloud.points.material.dispose()
    }
  }, [mesh, cloud])
  useLayoutEffect(() => {
    const canvas = gl.domElement
    function move(event: PointerEvent) {
      if (
        !cloud.points.visible ||
        analysis.progress <= 1.39 ||
        analysis.progress >= 2.5 ||
        !event.isPrimary
      )
        return
      if (event.pointerType === 'touch' && !event.buttons) return
      const { left, top, width, height } = canvas.getBoundingClientRect()
      cloud.aim.set(
        ((event.clientX - left) * 2) / width - 1,
        1 - ((event.clientY - top) * 2) / height,
        event.pointerType === 'touch' ? 0.7 : 1,
      )
      invalidate()
    }
    function leave() {
      if (!cloud.aim.z) return
      cloud.aim.z = 0
      invalidate()
    }
    function up(event: PointerEvent) {
      if (event.pointerType !== 'mouse') leave()
    }
    const controller = new AbortController()
    const { signal } = controller
    canvas.addEventListener('pointermove', move, { signal, passive: true })
    canvas.addEventListener('pointerdown', move, { signal, passive: true })
    canvas.addEventListener('pointerleave', leave, { signal })
    canvas.addEventListener('pointercancel', leave, { signal })
    canvas.addEventListener('pointerup', up, { signal })
    window.addEventListener('blur', leave, { signal })
    return () => controller.abort()
  }, [gl, cloud, invalidate])

  return function apply(
    p: number,
    restore: number,
    dt: number,
    pose: number[],
    w: number,
    h: number,
    length: number,
  ) {
    const { points, values, aim, input, count } = cloud
    if (p === 0 && uniforms.uBreak.value === 0) return
    uniforms.uRestore.value = restore
    uniforms.uBreak.value = p
    uniforms.uMotion.value = reduced ? 0 : 1
    uniforms.uFrameHeight.value = gl.domElement.height
    overlay.plane.visible = p === 0
    if (p > 0) overlay.rig.visible = p > 0.2 && p < 0.65
    surface.visible = p < 0.65 || restore > 0.5
    const drift = analysis.progress - finaleStart
    const dust = !reduced && drift > 0 && drift < 0.64
    if (dust || values.uDrift.value) {
      values.uDrift.value = dust ? drift : 0
      points.geometry.setDrawRange(0, dust ? Math.floor(count / 90) : count)
    }
    points.visible = dust || (p > 0.4 && restore < 0.8)
    cloud.hud ??= corruptionDisplay()
    cloud.hud(p, reduced, restore)
    cloud.restoreHUD ??= reconstructionDisplay()
    cloud.restoreHUD(restore, reduced)
    if (!points.visible || restore >= 0.5) {
      aim.set(0, 0, 0)
      input.set(0, 0, 0)
    }
    if (!p) return
    // After reconstruction only the small drift pass still needs particle data.
    if (restore === 1 && analysis.progress >= finaleStart) {
      if (dust) values.uPixelScale.value = gl.getPixelRatio()
      return
    }
    // Convert pointer coordinates to projected scene space. Touch is passive.
    if (!input.z && aim.z) input.set(aim.x, aim.y, 0)
    input.lerp(aim, reduced ? 1 : 1 - Math.exp(-11 * dt))
    if (aim.z === 0 && (input.z < 0.001 || reduced)) input.set(0, 0, 0)
    else if (input.distanceToSquared(aim) < 1e-8) input.copy(aim)
    if (!reduced && (input.z || aim.z) && !input.equals(aim)) invalidate()
    values.uPointer.value.copy(input)
    if (reduced) values.uPointer.value.z *= 0.45
    values.uPointer.value.z *= 1 - ease(restore, 0.35, 0.5)
    values.uViewport.value.set(w, h)
    const resolution = Math.max(0.55, (length * h) / 2600)
    values.uPixelScale.value =
      Math.max(0.81, 1.53 * Math.pow(50000 / count, 0.4) * resolution) *
      gl.getPixelRatio()
    const frame = ease(p, 0, 0.33),
      burst = ease(p, 0.65, 1),
      parallax = reduced
        ? 0
        : input.z * ease(p, 0.42, 0.64) * (1 - ease(restore, 0.35, 0.5))
    const mobile = w <= h
    pose[1] =
      MathUtils.lerp(pose[1], mobile ? 6.8 : 6.16, frame) +
      ease(p, 0.64, 0.925) * (mobile ? 6.95 : 3.96)
    pose[2] =
      MathUtils.lerp(pose[2], -0.21, frame) +
      burst * 0.44 +
      0.23 * parallax * input.x
    pose[3] =
      MathUtils.lerp(pose[3], 0.19, frame) -
      burst * 0.16 +
      0.17 * parallax * input.y
    pose[4] = MathUtils.lerp(pose[4], mobile ? -0.044 : -0.035, frame)
    pose[5] = MathUtils.lerp(pose[5], 0.004, frame)
    pose[6] = MathUtils.lerp(pose[6], 0.085, frame) + burst * 0.16
    pose[7] = MathUtils.lerp(pose[7], 0.14, frame) - burst * 0.28
    pose[8] =
      MathUtils.lerp(pose[8], mobile ? 0.21 : 0.056, frame) +
      burst * (mobile ? 0.72 : -0.13)
    reconstructPose(pose, restore, mobile)
  }
}
