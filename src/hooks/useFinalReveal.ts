import { useFrame } from '@react-three/fiber'
import { useContext, useMemo, useEffect, type RefObject } from 'react'
import {
  Color,
  Euler,
  MathUtils,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector2,
  Vector3,
  Quaternion,
  type Group,
  type DirectionalLight,
  type MeshStandardMaterial,
} from 'three'
import { analysis, ease, finaleStart, handoff } from '../store/analysis'
import { SceneContext } from '../store/scene'
import type { ScanUniforms } from '../materials/scanner'
import halo from '../shaders/halo.glsl?raw'
import { finale } from '../animations/finale'

export function useFinalReveal(
  ref: RefObject<Group | null>,
  model: { mesh: Mesh; surface: MeshStandardMaterial; uniforms: ScanUniforms },
  rig: Group,
) {
  const { reduced } = useContext(SceneContext)
  const s = useMemo(() => {
    const glow = new Mesh(
      new PlaneGeometry(2, 2),
      new ShaderMaterial({
        uniforms: {
          uForm: { value: 0 },
          uCenter: { value: new Vector2() },
          uAspect: { value: 1 },
        },
        vertexShader:
          'varying vec2 vUV; void main(){vUV=uv; gl_Position=vec4(position.xy,.9999,1.);}',
        fragmentShader: halo,
        transparent: true,
        depthWrite: false,
      }),
    )
    glow.frustumCulled = false
    glow.visible = false
    glow.renderOrder = -1
    return {
      glow,
      pos: new Vector3(),
      rot: new Quaternion(),
      angles: new Euler(),
      ice: new Color('#bde6ff'),
      base: new Color('#e1ecff'),
      keyColor: new Color('#f4f9ff'),
      progress: 0,
      rim: null as DirectionalLight | null,
      key: null as DirectionalLight | null,
    }
  }, [])
  useEffect(
    () => () => {
      s.glow.geometry.dispose()
      s.glow.material.dispose()
    },
    [s],
  )
  useFrame(({ camera, scene, size }) => {
    const g = ref.current
    const p = MathUtils.clamp(analysis.progress - finaleStart, 0, 1)
    if (!g || (!p && !s.progress)) return
    if (p !== s.progress) finale.seek(p)
    s.progress = p
    const rim = (s.rim ??= scene.getObjectByName('Rim') as DirectionalLight)
    const light = ease(p, handoff, 0.86)
    rim.color.copy(s.base).lerp(s.ice, light)
    rim.intensity = 1.3 + light * 5.2
    model.uniforms.uReveal.value = light
    s.glow.visible = p > 0
    if (!p) return

    // The lab reconstructs its pose on every frame until the blend reaches 1.
    const blend = ease(p, 0, handoff)
    const aspect = size.width / size.height
    const portrait = aspect <= 1
    const settle = ease(p, 0.34, 0.85)
    const turn = reduced ? 0 : 1 - ease(p, handoff, 1)
    const x = 0.5 + (portrait ? 0 : 0.18) * settle
    const y = 0.5 - (portrait ? 0.088 : 0) * settle
    const distance = portrait
      ? Math.max(7.5, 14.5 * aspect)
      : 7.15 + 1.18 * (1 - ease(aspect, 1.18, 1.58))
    const frame = 2 * distance * Math.tan(Math.PI / 12)
    const pivot = g.parent!.position
    s.pos.set(
      pivot.x - (x - 0.5) * frame * aspect,
      pivot.y - (y - 0.5) * frame,
      distance,
    )
    camera.position.lerp(s.pos, blend)
    camera.quaternion.identity()
    camera.updateMatrixWorld()
    s.angles.set(
      0.22 + 0.21 * turn,
      0.22 + 1.28 * turn,
      (portrait ? 0.2 : 0.4) - 0.4 * turn,
      'YXZ',
    )
    g.quaternion.slerp(s.rot.setFromEuler(s.angles), blend)

    const u = s.glow.material.uniforms
    u.uCenter.value.set(x, y)
    u.uAspect.value = aspect
    u.uForm.value = ease(p, 0, 0.54)
    if (p < handoff) return
    rig.visible = false
    model.mesh.material = model.surface
    scene.environmentIntensity = 0.71 + 0.19 * light
    scene.environmentRotation.y = 0.16 + 0.21 * light
    const key = (s.key ??= scene.getObjectByName('Key') as DirectionalLight)
    key.color.set('#ffffff').lerp(s.keyColor, light)
    key.intensity = 0.48 + 1.15 * light
  })
  return s.glow
}
