uniform float uBreak;
uniform float uRestore;
uniform float uMotion;

// Same continuous phase boundary for solid, wire and particles.
float signalHash(float n){return fract(sin(n*43.83)*4197.192);}
float damage(vec3 p){
  float block=signalHash(floor(p.y*47.)+floor(p.z*10.)*31.);
  return clamp(.5-.396*p.z+.092*sin(8.*p.y+4.*p.x)+.16*(block-.5),0.,1.);
}
float toWire(float seed){
  return smoothstep(.20+seed*.125,.266+seed*.13,uBreak);
}
float toCloud(float seed){
  return smoothstep(.40+seed*.154,.482+seed*.164,uBreak);
}

vec3 fracture(vec3 p){
  if (uBreak<=0. || uBreak>=.46 || uMotion==0.)return p;
  float ramp=smoothstep(.018,.19,uBreak)*(1.-smoothstep(.21,.46,uBreak));
  float row=floor(p.y*41.+p.z*2.);
  float phase=signalHash(row);
  float breakup=smoothstep(.53,.96,phase)*(.65+.35*sin(p.z*4.+p.y*7.));
  float wave=sin(p.z*3.+phase*19.+uBreak*49.);
  vec3 delta=vec3(.055*cos(phase*27.),.019*wave,.159*wave);
  return p+delta*breakup*ramp*uMotion;
}
