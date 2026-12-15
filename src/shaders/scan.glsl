// Signed distance to a moving plane, in the GLB's normalized model space.
if (uStrength > 0.0) {
  float delta = dot(vLocal, vec3(0.16, 0.04, 1.0)) - uSweep;
  float d = abs(delta);
  float aa = max(fwidth(delta), 0.0007);
  float core = 1.0 - smoothstep(0.002, 0.003 + aa, d);
  float halo = exp(-d * 26.0);
  float band = smoothstep(-0.075,0.0,delta)*(1.0-smoothstep(0.13,0.38,delta));
  float lines = 0.5+0.5*cos(vLocal.y * 355.0);
  vec3 acid = vec3(0.80, 1.0, 0.01);
  gl_FragColor.rgb *= 1.0 - uStrength*band*0.84;
  gl_FragColor.rgb += acid*(halo*0.58+band*(0.035+0.09*lines))*uStrength;
  gl_FragColor.rgb = mix(gl_FragColor.rgb,vec3(0.91,1.0,0.4),core*uStrength);
}
if(uFault>0.0){
  float slice = smoothstep(0.7,0.81,sin(vLocal.y*78.0+3.0*vLocal.z));
  vec3 detail=dFdx(gl_FragColor.rgb);
  gl_FragColor.rgb+=uFault*slice*vec3(detail.r*2.7,0.,-detail.b*2.7);
}
