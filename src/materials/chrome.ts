import { MeshStandardMaterial, type Texture } from 'three'
import polish from '../shaders/polish.glsl?raw'
import scan from '../shaders/scan.glsl?raw'
import type { ScanUniforms } from './scanner'

export function chrome(mask: Texture, uniforms: ScanUniforms) {
  const metal = new MeshStandardMaterial({
    name: 'Studio chrome',
    color: '#e4ecf7',
    vertexColors: true,
    metalness: 1,
    roughness: 0.135,
    roughnessMap: mask,
  })
  metal.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    const inputs =
      'varying vec3 vLocal; uniform float uSweep, uStrength, uFault;\n'
    shader.vertexShader =
      inputs +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      vLocal=position;
      if(uFault>0.0){
        float row=gl_Position.y/gl_Position.w;
        float strip=smoothstep(.86,.95,sin(row*57.0));
        gl_Position.x+=strip*uFault*0.009*gl_Position.w;
      }`,
      )
    shader.fragmentShader =
      inputs +
      shader.fragmentShader
        .replace('#include <roughnessmap_fragment>', polish)
        .replace(
          '#include <colorspace_fragment>',
          '#include <colorspace_fragment>\n' + scan,
        )
  }
  return metal
}
