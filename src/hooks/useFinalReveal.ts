import { useFrame } from '@react-three/fiber'
import { useContext, useMemo, useEffect, type RefObject } from 'react'
import {
  AdditiveBlending,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  Vector2,
  Vector3,
  Quaternion,
  Euler,
  Color,
  type Group,
  type DirectionalLight,
  type MeshStandardMaterial,
} from 'three'
import { analysis, ease } from '../store/analysis'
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
    const ring = new Mesh(
      new PlaneGeometry(2, 2),
      new ShaderMaterial({
        uniforms: { uForm: { value: 0 }, uScale: { value: new Vector2() } },
        vertexShader:
          'varying vec2 vUV; void main(){vUV=uv; gl_Position=vec4(position.xy,.9999,1.);}',
        fragmentShader: halo,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
    )
    ring.frustumCulled = false
    ring.visible = false
    return {
      ring,
      pos: new Vector3(),
      rot: new Quaternion(),
      angles: new Euler(),
      red: new Color('#ff2211'),
      base: new Color('#e1ecff'),
      progress: 0,
      rim: null as DirectionalLight | null,
      key: null as DirectionalLight | null,
    }
  }, [])
  useEffect(
    () => () => {
      s.ring.geometry.dispose()
      s.ring.material.dispose()
    },
    [s],
  )
  useFrame(({ camera, scene, size }) => {
    const g = ref.current
    const p = Math.min(1, Math.max(0, analysis.progress - 10 / 3))
    if (!g || (!p && !s.progress)) return
    if (p !== s.progress) finale.seek(p)
    s.progress = p
    const rim = (s.rim ??= scene.getObjectByName('Rim') as DirectionalLight)
    const form = ease(p, 0.42, 0.86)
    const light = ease(p, 0.39, 0.79)
    rim.color.copy(s.base).lerp(s.red, light)
    rim.intensity = 1.3 + light * 6
    model.uniforms.uReveal.value = light
    const ring = s.ring
    ring.visible = form > 0
    if (p < 0.19) {
      camera.position.x +=
        (g.parent!.position.x - camera.position.x) * ease(p, 0, 0.19)
      camera.updateMatrixWorld()
      return
    }
    // The reboot covers the hand-off. The lab hook reconstructs the user's
    // material and orientation every frame when scrubbing back.
    rig.visible = false
    model.mesh.material = model.surface
    scene.environmentIntensity = 0.78
    scene.environmentRotation.y = 0.36
    const key = (s.key ??= scene.getObjectByName('Key') as DirectionalLight)
    key.color.set('#ffffff')
    key.intensity = 0.7
    const aspect = size.width / size.height
    const mobile = aspect <= 1
    const radius = Math.min(mobile ? 0.246 : 0.284, aspect * 0.389)
    ring.material.uniforms.uScale.value.set(aspect / radius, 1 / radius)
    ring.material.uniforms.uForm.value = form
    const travel = reduced ? 1 : ease(p, 0.275, 0.93)
    const azimuth = (1 - travel) * 2.65 - 0.18
    const elevation = 0.1 + 0.36 * Math.sin(travel * Math.PI)
    const distance =
      (mobile ? Math.max(7.05, 12.1 * aspect) : 6.75) + 0.92 * (1 - travel)
    const pivot = g.parent!.position
    s.pos
      .setFromSphericalCoords(distance, Math.PI / 2 - elevation, azimuth)
      .add(pivot)
    camera.position.copy(s.pos)
    camera.lookAt(pivot)
    camera.updateMatrixWorld()
    g.quaternion.copy(
      s.rot.setFromEuler(
        s.angles.set(0.025, 0.12, mobile ? 0.24 : 0.043, 'YXZ'),
      ),
    )
  })
  return s.ring
}
