if (uBreak>0. && uRestore==0.) {
  float seed=damage(vLocal);
  float wire=toWire(seed);
  float row=gl_FragCoord.y/uFrameHeight;
  float channel=sin(row*165.+uBreak*72.);
  float tear=smoothstep(.78,.97,channel)*smoothstep(.025,.16,uBreak)
    *(1.-smoothstep(.23,.36,uBreak))*uMotion;
  vec3 shift=dFdx(gl_FragColor.rgb);
  gl_FragColor.rgb+=vec3(shift.r,0.,-shift.b)*tear*2.7;
  gl_FragColor.rgb*=1.-.49*tear;
  gl_FragColor.rgb+=tear*.11*mix(vec3(0.,.75,1.),vec3(1.,.04,.21),step(0.,sin(row*83.)));
  gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(.03,.036,.038),wire);
  // Keep the dark front as a depth mask until the local points take over.
  if(uBreak>.4 && toCloud(seed)>.999)discard;
}
