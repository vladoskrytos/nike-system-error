attribute vec3 aTarget;
attribute vec4 aSeeds;
uniform vec3 uPointer;
uniform vec2 uViewport;
uniform float uPixelScale, uDrift;
uniform sampler2D uMask;
varying vec3 vTint;
varying float vAlpha;
varying float vCore;
#ifndef COMPACT
varying vec3 vTrail;
#endif

vec2 turn(vec2 p,float a){
  float co=cos(a),si=sin(a);
  return mat2(co,si,-si,co)*p;
}
#include <attraction>
void main(){
  if (uDrift > 0.) {
    vec3 dust = position + (aSeeds.xyz - .5) * (.15 + 1.6 * uDrift);
    dust.y += uDrift * (.35 + aSeeds.y);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(dust, 1.);
    gl_PointSize = clamp((1.5 + 2. * aSeeds.x) * uPixelScale, 1., 5.);
    vAlpha = smoothstep(0., .13, uDrift) * (1. - smoothstep(.16, .64, uDrift)) * aSeeds.y;
    vTint = vec3(.73, .86, 1.);
    vCore = .55;
    #ifndef COMPACT
      vTrail = vec3(1., 0., 1.);
    #endif
    return;
  }
  float opacity=1.;
  float travel;
  float converted;
  float flow;
  float rnd=aSeeds.y;
  vec3 p;
  vec3 dest=aTarget;
  if(uRestore>0.){
    p=collectMatter(travel,opacity);
    converted=1.;
    flow=4.*travel*(1.-travel)*.4;
  }else{
    float seed=damage(position);
    converted=toCloud(seed);
    float collapse=clamp((uBreak-.65)/.35,0.,1.);
    float delay=seed*.52+.08*aSeeds.x;
    travel=smoothstep(delay,delay+.4,collapse);
    flow=4.*travel*(1.-travel);
    p=position;
    // A localized kick breaks up the conversion edge but resolves to the
    // exact sampled coordinates at the end of the silhouette phase.
    p+=normal*(converted*(1.-converted))*(.15+.28*aSeeds.z)*uMotion;
    float spin=uMotion*(.67+.34*seed);
    vec2 start=turn(p.zy,spin*travel);
    vec2 end=turn(dest.zy,-spin*(1.-travel));
    p.zy=mix(start,end,travel);
    p.x=mix(p.x,dest.x,travel);
    if(flow>0.){
      float curl=sin(9.*position.y+7.*position.z+travel*6.);
      #ifndef COMPACT
        curl+=.43*sin(19.*position.x-17.*position.y+travel*11.);
      #endif
      p+=uMotion*flow*(vec3(.16*curl,.18*cos(curl+position.z*5.),.43+.19*curl)
          +.28*(aSeeds.xyz-.5));
    }
  }
  // Fully absorbed / unconverted points produce no fragments.
  if(converted<=0. || opacity<=0.){
    vAlpha=0.;
    vTint=vec3(0.);
    vCore=.56;
    #ifndef COMPACT
      vTrail=vec3(1.,0.,1.);
    #endif
    gl_Position=vec4(2.,2.,2.,1.);
    gl_PointSize=1.;
    return;
  }
  vec4 view=modelViewMatrix*vec4(p,1.);
  vec4 clip=projectionMatrix*view;
  float influence=0.;
  if(uPointer.z>0.){
    vec2 aspect=vec2(uViewport.x/uViewport.y,1.);
    vec2 radial=(clip.xy/clip.w-uPointer.xy)*aspect;
    float dist=length(radial);
    influence=(1.-smoothstep(0.,.275*min(1.,aspect.x),dist))*uPointer.z;
    // Vary inertia through the cloud instead of clearing a sharp circular hole.
    float radiusNdc=min(1.,aspect.x);
    float mobility=.16+.96*aSeeds.x;
    vec2 push=radial+vec2(-radial.y,radial.x)*(.32*aSeeds.z-.16);
    clip.xy+=push/max(dist,.02*radiusNdc)*influence*mobility*.17*radiusNdc*clip.w/aspect;
  }
  gl_Position=clip;

  vec3 n=normalize(normalMatrix*normal);
  float facing=dot(n,normalize(-view.xyz));
  float front=smoothstep(-.075,.18,facing);
  float matte=texture2D(uMask,uv).g;
  float rim=pow(1.-abs(clamp(facing,-1.,1.)),2.);
  float spec=pow(max(0.,dot(n,normalize(vec3(-.35,.67,.67)))),6.);
  float high=pow(max(0.,dot(n,normalize(vec3(.58,-.54,.6)))),11.);
  float light=(.38+.53*rim+.84*spec+.36*max(n.y,0.)+.69*high)*
    mix(.65,1.12,smoothstep(.105,.32,matte))*sqrt(aSeeds.w);
  float shine=mix(.68,1.25,rnd);
  float acid=step(.84,aSeeds.z);
  float plume=smoothstep(.54,.83,.5+.28*sin(dest.y*8.+dest.z*2.)+.3*sin(dest.z*5.-dest.x*4.));
  float hue=mix(acid,max(1.-step(.38,aSeeds.z),plume),travel);
  vTint=mix(vec3(.82,.89,1.),vec3(.76,1.,.026),hue);
  float energy=mix(light*(.095+.905*front),shine,travel);
  vAlpha=opacity*converted*min(1.,energy*(.64+rnd*1.41)+influence*.38);
  float spark=pow(aSeeds.x,8.);
  float radius=(1.13+1.13*aSeeds.x+1.64*spark)*mix(1.03,1.37,travel);
  if(uRestore>0.)radius*=.69+.31*opacity;
  vCore=.56+.16*spark;
  float diameter=clamp(radius*uPixelScale*7./max(2.,-view.z),1.,12.);
  #ifndef COMPACT
    // A small subset of the particles stretches along the projected flow.
    vec2 axis=(mat3(modelViewMatrix)*(aTarget-position)).xy;
    float streak=flow*smoothstep(.87,.99,aSeeds.y)*uMotion;
    vTrail=vec3(axis*vec2(1.,-1.)/max(length(axis),.0001),1.+3.*streak);
    diameter*=vTrail.z;
  #endif
  gl_PointSize=diameter;
}
