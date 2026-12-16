import liquid from '../shaders/liquid.glsl?raw'
import fracture from '../shaders/fracture.glsl?raw'
import breakup from '../shaders/breakup.glsl?raw'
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
      fracture +
      liquid +
      'varying vec3 vLocal; varying float vEdge; uniform float uReveal, uSweep, uStrength, uFault, uFrameHeight;\n'
    shader.vertexShader =
      inputs +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
        #include <beginnormal_vertex>
        vec3 moltenPosition=position;
        vEdge=1.;
        if(uRestore>.5 && uRestore<1.){
          vEdge=metalFront(position);
          metalWave(moltenPosition,objectNormal);
        }`,
        )
        .replace(
          '#include <project_vertex>',
          `
      transformed=fracture(moltenPosition);
      #include <project_vertex>
      if(uBreak>0. && uBreak<.28 && uMotion>0.){
        float stripe=sin(gl_Position.y/gl_Position.w*79.+uBreak*89.);
        float kick=smoothstep(.91,.97,stripe)*smoothstep(.028,.155,uBreak)*(1.-smoothstep(.18,.28,uBreak));
        gl_Position.x+=kick*.028*gl_Position.w;
      }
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
        .replace(
          '#include <roughnessmap_fragment>',
          polish +
            `
          if(uRestore>.5 && uRestore<1.){
            if(vEdge<0.) discard;
            float liquidWeight=meltAmount();
            roughnessFactor=mix(roughnessFactor,.093,liquidWeight);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.67,.81,.97),liquidWeight*.79);
          }`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
          if(uRestore>.5 && uRestore<.81){
            float rim=1.-smoothstep(0.,.019,vEdge);
            outgoingLight+=vec3(.48,.88,1.)*rim*rim*1.6;
          }
          if(uReveal>0.){
            vec3 V=normalize(vViewPosition);
            float rim=1.-abs(dot(normal,V));
            float arc=1.-smoothstep(.0,.22,abs(dot(normal,V)-.41));
            outgoingLight+=uReveal*vec3(3.9,.032,.014)*(pow(rim,3.)+.31*arc*arc);
          }
          #include <opaque_fragment>`,
        )
        .replace(
          '#include <colorspace_fragment>',
          '#include <colorspace_fragment>\n' + scan + breakup,
        )
  }
  return metal
}
