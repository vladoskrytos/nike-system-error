// The DOM changes the requested finish and pose. Only the R3F frame loop
// writes to the model, camera and GPU uniforms.
export const finishes = [
  {
    name: 'Chrome',
    accent: '#CCFF00',
    glow: '#71869d',
    light: '#ffffff',
    power: 0.48,
    radiance: 0.71,
    description:
      'Mirror-polished silver. Studio reflections trace every contour.',
  },
  {
    name: 'Carbon',
    accent: '#ff884b',
    glow: '#965945',
    light: '#ffd4b5',
    power: 1.55,
    radiance: 1.08,
    description:
      'Woven carbon fibre. Interlocking strands catch the light at opposing angles.',
  },
  {
    name: 'Holographic',
    accent: '#c6a0ff',
    glow: '#684eaf',
    light: '#bdf9ff',
    power: 0.78,
    radiance: 0.94,
    description:
      'Iridescent film. The spectrum shifts with your viewing angle.',
  },
  {
    name: 'Wireframe',
    accent: '#baff27',
    glow: '#759c1f',
    light: '#ccff00',
    power: 0.23,
    radiance: 0.28,
    description:
      'Exposed topology. Luminous edges reveal the underlying triangle mesh.',
  },
  {
    name: 'Original',
    accent: '#68c6ff',
    glow: '#286392',
    light: '#fff6ef',
    power: 1.86,
    radiance: 1.38,
    description:
      'Original colour scan. Blue mesh, dark overlays and the white midsole.',
  },
] as const

export const lab = {
  panel: null as HTMLElement | null,
  mode: 0,
  yaw: 0,
  pitch: 0,
  zoom: 1,
  requested: false,
  loadTexture: () => {},
  textureStatus: (_status: 'ready' | 'error') => {},
}
