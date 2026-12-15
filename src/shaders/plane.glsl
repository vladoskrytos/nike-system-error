uniform float uStrength;
varying vec2 vUV;
void main(){
  vec2 edge=min(vUV,1.0-vUV);
  float border=min(edge.x,edge.y);
  float line=1.-smoothstep(.001,.002+min(.014,fwidth(border)),border);
  float power=.06+.73*line+.17*exp(-border*32.);
  #ifndef COMPACT
    vec2 grid=abs(fract(vUV*vec2(12.,17.)+.5)-.5);
    float lattice=1.-smoothstep(.002,.025,min(grid.x,grid.y));
    power+=.115*lattice;
  #endif
  gl_FragColor=vec4(.6,1.,.0,power*uStrength);
}
