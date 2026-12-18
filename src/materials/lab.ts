import {
  AdditiveBlending,
  Color,
  DoubleSide,
  MeshStandardMaterial,
  ShaderMaterial,
  SRGBColorSpace,
  RepeatWrapping,
  TextureLoader,
  type Texture,
} from 'three'
import polish from '../shaders/polish.glsl?raw'
import program from '../shaders/program.glsl?raw'
import finishes from '../shaders/finishes.glsl?raw'

export function labMaterials(chrome: MeshStandardMaterial) {
  const uniforms = {
    uFrom: { value: 0 },
    uTo: { value: 0 },
    uMix: { value: 1 },
    uChrome: { value: 0 },
    uOriginal: { value: null as Texture | null },
    uAccent: { value: new Color('#ccff00') },
  }
  const surface = chrome.clone()
  surface.name = 'Material lab'
  surface.side = DoubleSide
  surface.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader =
      'varying vec3 vPoint, vRestNormal;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    vPoint=position;
    vRestNormal=normal;
   `,
      )
    shader.fragmentShader =
      program +
      'uniform sampler2D uOriginal; uniform vec3 uAccent; varying vec3 vRestNormal;\n' +
      shader.fragmentShader
        .replace('#include <roughnessmap_fragment>', polish)
        .replace(
          '#include <normal_fragment_maps>',
          `
      #include <normal_fragment_maps>
      float edge=writeDistance();
      float id=finishID(edge);
      vec3 silver = diffuseColor.rgb;
      float polishWidth = roughnessFactor;
      applyFinish(id,normal,normalize(vViewPosition),diffuseColor.rgb,roughnessFactor,metalnessFactor,totalEmissiveRadiance);
      if(uMix>0. && uMix<1.){
        float band=1.-smoothstep(.0,.032,abs(edge));
        totalEmissiveRadiance+=uAccent*(2.5*band*band+.23*band);
      }
      diffuseColor.rgb = mix(diffuseColor.rgb, silver, uChrome);
      roughnessFactor = mix(roughnessFactor, polishWidth, uChrome);
      metalnessFactor = mix(metalnessFactor, 1., uChrome);
      totalEmissiveRadiance *= 1. - uChrome;
    `,
        )
        .replace('void main() {', finishes + '\nvoid main() {')
  }
  const wire = new ShaderMaterial({
    name: 'Lab topology',
    uniforms,
    wireframe: true,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    vertexShader: `
    varying vec3 vPoint;
    void main(){
      vPoint=position;
      vec4 view=modelViewMatrix*vec4(position,1.);
      view.z+=.021;
      gl_Position=projectionMatrix*view;
    }`,
    fragmentShader:
      program +
      `
    void main(){
      if(abs(finishID(writeDistance())-3.)>.1)discard;
      float energy=.47+.2*sin(8.*vPoint.z+13.*vPoint.y);
      gl_FragColor=vec4(.44,1.,.026,energy*(1.-uChrome));
    }`,
  })
  let pending = false,
    disposed = false
  function load(onResult: (ready: boolean) => void) {
    if (pending || uniforms.uOriginal.value) return
    pending = true
    new TextureLoader().load(
      import.meta.env.BASE_URL + 'models/air-tn-base.webp',
      (texture) => {
        if (disposed) {
          texture.dispose()
          return
        }
        texture.flipY = false
        texture.colorSpace = SRGBColorSpace
        texture.wrapS = texture.wrapT = RepeatWrapping
        texture.needsUpdate = true
        uniforms.uOriginal.value = texture
        onResult(true)
      },
      undefined,
      () => {
        pending = false
        if (!disposed) onResult(false)
      },
    )
  }
  return {
    surface,
    wire,
    uniforms,
    load,
    dispose() {
      disposed = true
      surface.dispose()
      wire.dispose()
      uniforms.uOriginal.value?.dispose()
    },
  }
}
