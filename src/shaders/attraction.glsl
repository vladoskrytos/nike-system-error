// Start on the retained orbital paths. Tighten the streams into local
// clusters, then pull each particle onto its exact original surface sample.
vec3 collectMatter(out float airborne, out float opacity) {
  vec3 q=position;
  if (uRestore>=.50) {
    airborne=0.;
    float edge=metalFront(position);
    float bind=smoothstep(-.05,.023,edge);
    opacity=1.-bind;
    vec3 n=normal;
    metalWave(q,n);
    q+=normal*uMotion*bind*(1.-bind)*(.085+.08*aSeeds.x);
  } else {
    float gather=clamp(4.*uRestore,0.,1.);
    float brake=1.-pow(1.-gather,3.);
    float drift=smoothstep(0.,.25,uRestore);
    float angle=atan(aTarget.y*1.48,aTarget.z);
    float knot=angle-.083*sin(angle*11.);
    vec3 core=vec3(.31*aTarget.x,.40*sin(knot),.77*cos(knot));
    core.yz*=1.+.16*sin(knot*3.+aTarget.x*7.);
    core+=.135*position+.065*(aSeeds.xyz-.5);
    vec3 stream=mix(aTarget,core,drift*.85);
    stream.zy=turn(stream.zy,.56*brake*uMotion);
    float delay=.112*(.55*aSeeds.x+.45*(.5+.5*position.z));
    float fit=smoothstep(.25+delay,.388+delay,uRestore);
    airborne=1.-fit;
    stream.zy=turn(stream.zy,-1.27*fit*uMotion);
    q=mix(stream,position,fit);
    q.y+=.52*fit*airborne*uMotion*sin(4.*position.z+stream.x*6.+4.*fit);
    // Compensate for additive overdraw while the streams converge.
    opacity=1.-.62*smoothstep(0.,.23,uRestore)*airborne;
  }
  return q;
}
