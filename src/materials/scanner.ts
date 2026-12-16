import fracture from '../shaders/fracture.glsl?raw'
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
  uBreak: { value: 0 },
  uReveal: { value: 0 },
  uRestore: { value: 0 },
  uMotion: { value: 1 },
  uFrameHeight: { value: 1 },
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
      vertexShader:
        fracture +
        `
    varying vec3 vLocal;
    uniform float uSweep;
    varying float vDelta;
    void main(){
      vDelta=dot(position,vec3(.16,.04,1.))-uSweep;
      vLocal=position;
      vec4 view=modelViewMatrix*vec4(fracture(position),1.);
      view.z+=.023;
      gl_Position=projectionMatrix*view;
    }`,
      fragmentShader:
        fracture +
        `
    varying vec3 vLocal;
    varying float vDelta;
    uniform float uStrength;
    void main(){
      if(uBreak>0.){
        float region=damage(vLocal);
        float reveal=toWire(region);
        float fading=1.-toCloud(region);
        float stripe=.5+.5*sin(vLocal.z*6.+vLocal.y*11.+uBreak*21.);
        float edge=4.*reveal*(1.-reveal);
        vec3 tone=mix(vec3(.69,.78,.9),vec3(.69,1.,.04),max(edge,smoothstep(.57,.84,stripe)));
        gl_FragColor=vec4(tone,reveal*fading*(.32+.25*edge));
        return;
      }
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
    wire,
    plane,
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
