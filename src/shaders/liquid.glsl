// Uniformly scaled object coordinates. Both the particles and the original
// chrome surface follow the same three shears during fusion.
float meltAmount() {
  return smoothstep(.50,.62,uRestore)*(1.-smoothstep(.80,1.,uRestore));
}

float metalFront(vec3 p) {
  float filaments = sin(12.*p.y+5.*p.z+3.*p.x) +
                    .52*sin(26.*p.x-17.*p.y+3.*p.z) +
                    .19*sin(46.*p.z+27.*p.y);
  float arrival = clamp(.5+.349*p.z+.081*filaments,.051,.975);
  return (uRestore-.5)/.3-arrival;
}

// The inverse transpose of each shear gives an analytic normal correction.
// No finite differences, framebuffer reads or time-based simulation.
void metalWave(inout vec3 p, inout vec3 n) {
  float envelope=meltAmount()*uMotion;
  float t=25.*(uRestore-.5);
  float a=9.*p.z+4.*p.y-t;
  p.x+=.068*envelope*sin(a);
  n.yz-=n.x*.068*envelope*cos(a)*vec2(4.,9.);
  a=7.*p.z+5.*p.x-.74*t;
  p.y+=.041*envelope*sin(a);
  n.xz-=n.y*.041*envelope*cos(a)*vec2(5.,7.);
  a=16.*p.y-7.*p.z+t;
  p.x+=.028*envelope*sin(a);
  n.yz-=n.x*.028*envelope*cos(a)*vec2(16.,-7.);
}
