import { useContext, useEffect, useMemo, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  Color,
  Euler,
  MathUtils,
  Quaternion,
  Vector3,
  type DirectionalLight,
  type Group,
  type Mesh,
  type MeshStandardMaterial,
} from 'three'
import { analysis, ease, finaleStart, handoff } from '../store/analysis'
import { finishes, lab } from '../store/materialLab'
import { SceneContext } from '../store/scene'
import { labMaterials } from '../materials/lab'
import type { scanner } from '../materials/scanner'

export function useMaterialLab(
  group: RefObject<Group | null>,
  model: { mesh: Mesh; surface: MeshStandardMaterial },
  overlay: ReturnType<typeof scanner>,
) {
  const { scene, invalidate, gl, camera } = useThree()
  const { reduced } = useContext(SceneContext)
  const state = useMemo(
    () => ({
      materials: labMaterials(model.surface),
      scanWire: overlay.wire.material,
      camera: new Vector3(),
      identity: new Quaternion(),
      angles: new Euler(),
      rotation: new Quaternion(),
      light: new Color(),
      accent: new Color(),
      orientation: new Quaternion(),
      zoom: 1,
      inside: false,
      promoted: false,
      progress: -1,
      exit: 0,
      from: 0,
      to: 0,
      mix: 1,
      key: null as DirectionalLight | null,
      backdrop: null as HTMLElement | null,
      rebuild: null as HTMLElement | null,
    }),
    [model, overlay],
  )
  useEffect(() => {
    // Queue programs off the first scroll path. compile() traverses hidden
    // meshes too. The temporary assignment is synchronous and never rendered.
    const id = requestAnimationFrame(() => {
      if (
        analysis.progress ||
        !gl.extensions.has('KHR_parallel_shader_compile')
      )
        return
      gl.compile(scene, camera)
      const normal = model.mesh.material,
        wire = overlay.wire.material
      try {
        model.mesh.material = state.materials.surface
        overlay.wire.material = state.materials.wire
        gl.compile(model.mesh, camera, scene)
      } finally {
        model.mesh.material = normal
        overlay.wire.material = wire
      }
    })
    return () => cancelAnimationFrame(id)
  }, [gl, camera, scene, model, overlay, state])
  useEffect(() => {
    lab.loadTexture = () =>
      state.materials.load((ok) => {
        lab.textureStatus(ok ? 'ready' : 'error')
        invalidate()
      })
    return () => {
      lab.requested = false
      lab.loadTexture = () => {}
      state.materials.dispose()
      model.mesh.material = model.surface
      overlay.wire.material = state.scanWire
    }
  }, [model, overlay, state, invalidate])

  // Runs after the scroll pose. Blend from its exact final frame, even when
  // traversing the boundary in reverse with an arbitrary user rotation.
  useFrame(({ camera, size }, dt) => {
    const panel = lab.panel,
      hero = analysis.hero,
      g = group.current,
      s = state
    if (!panel || !hero || !g) return
    if (analysis.progress >= 2.6 && !lab.requested) {
      lab.requested = true
      lab.loadTexture()
    }
    // Promote the fading UI only during the lab approach and exit.
    const promote = analysis.progress > 2.8 && analysis.progress < 3.52
    if (promote !== s.promoted) {
      panel.style.willChange = promote ? 'opacity' : 'auto'
      s.promoted = promote
    }
    const progress = MathUtils.clamp((analysis.progress - 3) * 3, 0, 1)
    if (!progress && s.progress <= 0) return
    const enter = ease(progress, 0, 0.84)
    const key = (s.key ??= scene.getObjectByName('Key') as DirectionalLight)
    const backdrop = (s.backdrop ??=
      hero.querySelector<HTMLElement>('.lab-light')!)
    const rebuild = (s.rebuild ??= hero.querySelector<HTMLElement>('.rebuild')!)
    const exitProgress = analysis.progress - finaleStart
    const out = ease(exitProgress, 0, 0.115)
    if (s.progress !== progress || s.exit !== out) {
      s.exit = out
      const alpha = ease(progress, 0.25, 0.76)
      rebuild.style.setProperty(
        '--rebuild-visible',
        String(1 - ease(progress, 0, 0.34)),
      )
      const visibility = alpha * (1 - out)
      panel.style.setProperty('--lab-visibility', String(visibility))
      backdrop.style.opacity = String(0.29 * visibility)
      const inert = progress < 0.76 || out > 0
      if (panel.inert !== inert) panel.inert = inert
      rebuild.setAttribute(
        'aria-hidden',
        String(progress > 0.25 || analysis.progress < 2.03),
      )
      s.progress = progress
    }
    if (!progress) {
      hero.removeAttribute('data-luminous')
      s.inside = false
      model.mesh.material = model.surface
      overlay.wire.material = s.scanWire
      scene.environmentIntensity = 0.65
      scene.environmentRotation.y = 0
      key.intensity = 0.4
      key.color.set('#ffffff')
      return
    }
    // A reduced-motion jump can skip the lab entirely. Track the scroll
    // interval separately so returning still restores the original lights.
    if (exitProgress >= handoff) {
      hero.removeAttribute('data-luminous')
      return
    }
    const { surface, wire, uniforms: u } = s.materials
    const target = lab.mode === 4 && !u.uOriginal.value ? 0 : lab.mode
    if (!s.inside || s.to !== target)
      backdrop.style.setProperty('--lab-light', finishes[target].glow)
    const step = dt > 0.1 ? 1 / 60 : Math.min(0.05, dt)
    const compact = size.width <= size.height
    const blend = reduced ? 1 : 1 - Math.exp(-15 * step)
    s.angles.set(0.14 + lab.pitch, 0.2 + lab.yaw, -0.035, 'YXZ')
    s.rotation.setFromEuler(s.angles)
    if (!s.inside) {
      s.orientation.copy(s.rotation)
      s.zoom = lab.zoom
      s.from = s.to = target
      s.mix = 1
      s.inside = true
    }
    s.orientation.slerp(s.rotation, blend)
    s.zoom = MathUtils.lerp(s.zoom, lab.zoom, blend)
    if (s.orientation.angleTo(s.rotation) < 1e-5) s.orientation.copy(s.rotation)
    if (Math.abs(s.zoom - lab.zoom) < 1e-5) s.zoom = lab.zoom
    g.quaternion.slerp(s.orientation, enter)
    const aspect = size.width / size.height
    const viewHeight = 14 * Math.tan(Math.PI / 12)
    const distance = (compact ? Math.max(7.32, 11.3 * aspect) : 6.41) / s.zoom
    const frame = (viewHeight * distance) / 7
    s.camera.set(
      -aspect * (0.022 * viewHeight + (compact ? 0 : 0.134) * frame),
      0.019 * viewHeight - (compact ? 0.071 : 0.058) * frame,
      distance,
    )
    camera.position.lerp(s.camera, enter)
    camera.quaternion.slerp(s.identity, enter)
    camera.updateMatrixWorld()

    // Queue only the most recent choice. An interrupted write finishes
    // quickly before a new sweep, with no overlapping tweens or timeouts.
    if (s.mix === 1 && target !== s.to) {
      s.from = s.to
      s.to = target
      s.mix = 0
    }
    s.mix = reduced
      ? 1
      : Math.min(1, s.mix + step * (s.to === target ? 2.45 : 9))
    if (s.mix === 1) s.from = s.to
    if (
      s.mix < 1 ||
      s.to !== target ||
      !s.orientation.equals(s.rotation) ||
      s.zoom !== lab.zoom
    )
      invalidate()
    const mode = finishes[s.to],
      previous = finishes[s.from]
    const restore = ease(exitProgress, 0.02, handoff)
    u.uChrome.value = restore
    const power = MathUtils.lerp(
      MathUtils.lerp(previous.power, mode.power, s.mix),
      finishes[0].power,
      restore,
    )
    const radiance = MathUtils.lerp(
      MathUtils.lerp(previous.radiance, mode.radiance, s.mix),
      finishes[0].radiance,
      restore,
    )
    scene.environmentIntensity = MathUtils.lerp(0.65, radiance, enter)
    scene.environmentRotation.y =
      enter *
      (0.16 + 0.13 * MathUtils.lerp(s.from, s.to, s.mix) * (1 - restore))
    key.intensity = MathUtils.lerp(0.4, power, enter)
    key.color
      .set('#ffffff')
      .lerp(
        s.light.set(previous.light).lerp(s.accent.set(mode.light), s.mix),
        enter * (1 - restore),
      )
    model.mesh.material = surface
    overlay.wire.material = wire
    const writing = progress < 0.72 && s.to !== 0
    u.uFrom.value = writing ? 0 : s.from
    u.uTo.value = s.to
    u.uMix.value = writing ? ease(progress, 0.09, 0.72) : s.mix
    u.uAccent.value.set(mode.accent)
    overlay.rig.visible = u.uFrom.value === 3 || s.to === 3
    const luminous = overlay.rig.visible && progress > 0.5 && out < 1
    if (hero.hasAttribute('data-luminous') !== luminous)
      hero.toggleAttribute('data-luminous', luminous)
  })
}
