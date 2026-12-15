// A 2/2 twill in object space. Its pitch stays fixed as the shoe turns.
// Fade the individual yarns below the pixel footprint.
vec2 twill(vec2 plane){
  vec2 p=mat2(.8,.6,-.6,.8)*plane*63.;
  vec2 tile=floor(p);
  float over=step(2.,mod(tile.x-tile.y,4.));
  float thread=mix(fract(p.x),fract(p.y),over);
  float curve=sin(thread*3.14159265);
  float glint=curve*(.32+.68*over)*(.93+.07*cos(thread*25.13));
  float coverage=1.-smoothstep(.42,1.3,length(fwidth(p)));
  return mix(vec2(.4,.5),vec2(glint,over),coverage);
}

void applyFinish(float id, vec3 N, vec3 V, inout vec3 base,
                 inout float glossWidth, inout float metal, inout vec3 emission){
  float facing=clamp(dot(N,V),0.,1.);
  float rim=1.-facing;
  float ao=vColor.r;
  if(id<.5) return;
  if(id<1.5){
    vec3 n=abs(vRestNormal);
    vec3 w=n*n*n*n;
    w/=max(.001,w.x+w.y+w.z);
    vec2 weave=w.x*twill(vPoint.zy)+w.y*twill(vPoint.zx)+w.z*twill(vPoint.xy);
    base=vec3(.041,.045,.052)*(.16+weave.x*2.35)*ao;
    glossWidth=.44-.24*weave.x;
    metal=.77;
    emission=vec3(.095,.105,.115)*rim*rim*ao*(.38+weave.y);
  }else if(id<2.5){
    float angle=1.6*rim+.26*N.y+.18*N.x+.23*vPoint.z+.085*sin(vPoint.z*6.+vPoint.y*5.);
    vec3 tint=.53+.47*cos(6.28318*(angle+vec3(.39,.11,-.16)));
    tint.b=max(tint.b,.47);
    base=(.07+tint*tint)*ao;
    glossWidth=.175;
    metal=.84;
    emission=ao*tint*(.08+.43*rim*rim);
  }else if(id<3.5){
    base=vec3(.003,.006,.001);
    metal=0.;
    glossWidth=1.;
    emission=vec3(.52,1.,.017)*ao*(.025+.32*rim*rim*rim);
  }else{
    // glTF PBR defaults for the original scan, with its unmodified sRGB map.
    base=texture2D(uOriginal,vRoughnessMapUv).rgb;
    glossWidth=1.;
    metal=0.;
  }
}
