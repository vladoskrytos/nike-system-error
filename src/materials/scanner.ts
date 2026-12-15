import {
  BufferGeometry,
  BufferAttribute,
  PlaneGeometry,
  ShaderMaterial,
  Mesh,
  DoubleSide,
  AdditiveBlending,
  Group,
} from 'three'
import planeFragment from '../shaders/plane.glsl?raw'

export const scanUniforms = () => ({
  uSweep: { value: 1.07 },
  uStrength: { value: 0 },
  uFault: { value: 0 },
})
export type ScanUniforms = ReturnType<typeof scanUniforms>

export function scanner(
  mesh: Mesh,
  indices: ArrayBuffer,
  uniforms: ScanUniforms,
  compact: boolean,
) {
  const rig = new Group()
  const common = {
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  }
  const plane = new Mesh(
    new PlaneGeometry(0.98, 1.36),
    new ShaderMaterial({
      ...common,
      side: DoubleSide,
      forceSinglePass: true,
      defines: compact ? { COMPACT: 1 } : {},
      vertexShader: `
    uniform float uSweep;
    varying vec2 vUV;
    void main(){
      vUV=uv;
      vec3 point=vec3(position.xy,uSweep-dot(position.xy,vec2(.16,.04)));
      gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
    }`,
      fragmentShader: planeFragment,
    }),
  )
  plane.frustumCulled = false
  // Only an index buffer is unique. Position data stays on the original mesh.
  const topology = new BufferGeometry()
  topology.setAttribute('position', mesh.geometry.getAttribute('position'))
  topology.setIndex(new BufferAttribute(new Uint32Array(indices), 1))
  const wire = new Mesh(
    topology,
    new ShaderMaterial({
      ...common,
      wireframe: true,
      vertexShader: `
    uniform float uSweep;
    varying float vDelta;
    void main(){
      vDelta=dot(position,vec3(.16,.04,1.))-uSweep;
      vec4 view=modelViewMatrix*vec4(position,1.);
      view.z+=.023;
      gl_Position=projectionMatrix*view;
    }`,
      fragmentShader: `
    varying float vDelta;
    uniform float uStrength;
    void main(){
      float weight=smoothstep(-.05,.03,vDelta)*(1.-smoothstep(.1,.36,vDelta));
      gl_FragColor=vec4(.54,1.,.025,weight*.47*uStrength);
    }`,
    }),
  )
  rig.add(plane, wire)
  rig.visible = false
  mesh.add(rig)
  return {
    rig,
    dispose() {
      mesh.remove(rig)
      topology.deleteAttribute('position')
      topology.dispose()
      wire.material.dispose()
      plane.geometry.dispose()
      plane.material.dispose()
    },
  }
}
