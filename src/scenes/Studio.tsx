import { useContext, useEffect, useLayoutEffect, useMemo } from 'react'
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

function Shoe({ resources }: { resources: BootResources }) {
  const { scene } = useLoader(
    GLTFLoader,
    import.meta.env.BASE_URL + 'models/air-tn.glb',
    (loader) => loader.setMeshoptDecoder(MeshoptDecoder),
    resources.bytes,
  )
  const ref = useInspection()
  const { width, height } = useThree((s) => s.viewport)
  const model = useMemo(() => {
    const copy = scene.clone()
    const mask = (
      copy.getObjectByProperty('isMesh', true) as Mesh<
        BufferGeometry,
        MeshStandardMaterial
      >
    ).material.roughnessMap
    if (!mask) throw new Error('Missing finish mask')
    const surface = chrome(mask)
    copy.traverse((node) => {
      if ('isMesh' in node) Object.assign(node, { material: surface })
    })
    const bounds = new Box3().setFromObject(copy)
    copy.position.sub(bounds.getCenter(new Vector3()))
    return { copy, surface, length: bounds.getSize(new Vector3()).z }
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
  useEffect(() => () => model.surface.dispose(), [model])
  const scale =
    Math.min(width * (width < height ? 0.9 : 0.59), height * 0.76) /
    model.length
  return (
    <group position={[-width * 0.022, height * 0.019, 0]}>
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
      <directionalLight position={[-3, 5, 4]} intensity={0.4} />
      <directionalLight position={[2, 3, -4]} intensity={1.3} color="#e1ecff" />
      <Shoe resources={resources} />
    </>
  )
}
