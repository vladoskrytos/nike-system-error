import { useRealityCorrupted } from './RealityCorrupted'
import { useFinalReveal } from '../hooks/useFinalReveal'
import { useMaterialLab } from '../hooks/useMaterialLab'
import { scanner, scanUniforms } from '../materials/scanner'
import { useAnalysis } from '../hooks/useAnalysis'
import indexUrl from './scan-index.bin?url'
import { FileLoader } from 'three'
import {
  Suspense,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
} from 'react'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import type { BootResources } from '../store/boot'
import { useThree, useLoader } from '@react-three/fiber'
import {
  Box3,
  Vector3,
  Mesh,
  MeshStandardMaterial,
  BufferGeometry,
} from 'three'
import { useInspection } from '../hooks/useInspection'
import { chrome } from '../materials/chrome'
import { studioMap } from '../utils/studio'
import { SceneContext } from '../store/scene'

// Start the topology transfer alongside GLB decoding, before useLoader suspends.
useLoader.preload(FileLoader, indexUrl, (loader) =>
  loader.setResponseType('arraybuffer'),
)

function Shoe({ resources }: { resources: BootResources }) {
  const { scene } = useLoader(
    GLTFLoader,
    import.meta.env.BASE_URL + 'models/air-tn.glb',
    (loader) => loader.setMeshoptDecoder(MeshoptDecoder),
    resources.bytes,
  )
  const indices = useLoader(FileLoader, indexUrl, (loader) =>
    loader.setResponseType('arraybuffer'),
  ) as ArrayBuffer
  const { profile } = useContext(SceneContext)
  const ref = useInspection()
  const size = useThree((s) => s.size)
  // Keep the frame of reference independent of the moving camera.
  const height = 14 * Math.tan(Math.PI / 12),
    width = (height * size.width) / size.height
  const model = useMemo(() => {
    const copy = scene.clone()
    const mask = (
      copy.getObjectByProperty('isMesh', true) as Mesh<
        BufferGeometry,
        MeshStandardMaterial
      >
    ).material.roughnessMap
    if (!mask) throw new Error('Missing finish mask')
    const uniforms = scanUniforms()
    const surface = chrome(mask, uniforms)
    copy.traverse((node) => {
      if ('isMesh' in node) Object.assign(node, { material: surface })
    })
    const bounds = new Box3().setFromObject(copy)
    copy.position.sub(bounds.getCenter(new Vector3()))
    return {
      copy,
      surface,
      uniforms,
      mesh: copy.getObjectByProperty('isMesh', true) as Mesh,
      length: bounds.getSize(new Vector3()).z,
    }
  }, [scene])
  useLayoutEffect(() => {
    resources.decoded()
    // Wait for the actual shoe draw, including the environment and shader.
    const mesh = model.copy.getObjectByProperty('isMesh', true)!
    const previous = mesh.onAfterRender
    let frame = 0
    mesh.onAfterRender = function (...args) {
      previous.apply(this, args)
      mesh.onAfterRender = previous
      frame = requestAnimationFrame(resources.rendered)
    }
    return () => {
      mesh.onAfterRender = previous
      cancelAnimationFrame(frame)
    }
  }, [model, resources])
  const overlay = useMemo(
    () => scanner(model.mesh, indices, model.uniforms, profile.radiance <= 512),
    [model, indices, profile],
  )
  useEffect(() => overlay.dispose, [overlay])
  useEffect(() => () => model.surface.dispose(), [model])
  const scale =
    Math.min(width * (width < height ? 0.9 : 0.59), height * 0.76) /
    model.length
  const applyCorruption = useRealityCorrupted(
    model.mesh,
    model.surface,
    overlay,
    model.uniforms,
  )
  useAnalysis(
    ref,
    model.mesh,
    overlay.rig,
    model.uniforms,
    scale * model.length,
    applyCorruption,
  )
  useMaterialLab(ref, model, overlay)
  const glow = useFinalReveal(ref, model, overlay.rig)
  return (
    <group position={[-width * 0.022, height * 0.019, 0]}>
      <primitive object={glow} dispose={null} />
      <group ref={ref} rotation={[0.07, 0.11, 0]}>
        <group rotation={[0, 0, 0.23]} scale={scale}>
          <group rotation={[0, Math.PI / 2, 0]}>
            <primitive object={model.copy} dispose={null} />
          </group>
        </group>
      </group>
    </group>
  )
}

export function Studio({ resources }: { resources: BootResources }) {
  const { profile } = useContext(SceneContext)
  const scene = useThree((s) => s.scene)
  useLayoutEffect(() => {
    scene.environmentIntensity = 0.65
  }, [scene])
  const map = useMemo(() => studioMap(profile.radiance), [profile])
  useEffect(() => () => map.dispose(), [map])
  return (
    <>
      <primitive object={map} attach="environment" />
      <directionalLight name="Key" position={[-3, 5, 4]} intensity={0.4} />
      <directionalLight
        name="Rim"
        position={[2, 3, -4]}
        intensity={1.3}
        color="#e1ecff"
      />
      <Suspense fallback={null}>
        <Shoe resources={resources} />
      </Suspense>
    </>
  )
}
