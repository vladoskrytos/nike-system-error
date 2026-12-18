varying vec2 vUV;
uniform float uForm, uAspect;
uniform vec2 uCenter;

void main() {
  vec2 p = (vUV - uCenter) * vec2(uAspect, 1.);
  float depth = 1. - vUV.y;
  float portrait = 1. - step(1.001, uAspect);
  float scale = mix(1., clamp(uAspect * 1.35, .55, .88), portrait);
  p /= scale;
  float width = .135 + .26 * depth;
  float axis = (p.x - .10 * p.y) / width;
  float shaft = exp(-axis * axis * 1.75) * exp(-depth * 2.45);
  shaft *= mix(1., .15 + .85 * smoothstep(.27, .53, depth), portrait);
  float veil = exp(-dot(p * vec2(1.45, 1.1), p * vec2(1.45, 1.1)) * 6.);
  float pool = exp(-p.x*p.x*10. - pow(abs(p.y + .295) * 26., 2.));
  vec3 mist = vec3(.51, .65, .78) * shaft + vec3(.19, .26, .34) * veil;
  mist += vec3(.07, .09, .12) * pool;
  mist *= 1. - .9 * smoothstep(.72, .96, depth);
  mist *= mix(1., smoothstep(.12, .54, depth), portrait);
  float noise = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584))));
  gl_FragColor = vec4(vec3(.026) + mist + (noise - .5) * .012, uForm);
}
