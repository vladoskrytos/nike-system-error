varying vec3 vTint;
varying float vAlpha;
varying float vCore;
#ifndef COMPACT
varying vec3 vTrail;
#endif
void main(){
  vec2 q=gl_PointCoord*2.-1.;
  #ifndef COMPACT
    q=vec2(dot(q,vTrail.xy),dot(q,vec2(-vTrail.y,vTrail.x))*vTrail.z);
  #endif
  float d=dot(q,q);
  float lens=1.-smoothstep(.01,vCore,d);
  float glow=.215*max(0.,1.-d);
  gl_FragColor=vec4(vTint,(lens+glow)*vAlpha);
}
