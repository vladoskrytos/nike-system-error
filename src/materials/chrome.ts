import { MeshStandardMaterial, type Texture } from 'three'
import polish from '../shaders/polish.glsl?raw'

export function chrome(mask: Texture) {
  const metal = new MeshStandardMaterial({
    name: 'Studio chrome',
    color: '#e4ecf7',
    vertexColors: true,
    metalness: 1,
    roughness: 0.135,
    roughnessMap: mask,
  })
  metal.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <roughnessmap_fragment>',
      polish,
    )
  }
  return metal
}
