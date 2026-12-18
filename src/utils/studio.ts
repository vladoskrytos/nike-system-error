import {
  DataTexture,
  EquirectangularReflectionMapping,
  HalfFloatType,
  RGBAFormat,
  DataUtils,
  LinearFilter,
} from 'three'

// Linear radiance, not a background image. The renderer prefilters this HDRI once.
export function studioMap(width: number) {
  const height = width / 2
  const pixels = new Uint16Array(width * height * 4)
  // azimuth, elevation, half width, half height, radiance, feather, tilt
  const panels = [
    [-1.22, 1.03, 0.85, 0.15, 2.8, 0.12, -0.15],
    [1.54, 0.65, 0.11, 0.65, 4, 0.055, 0.15],
    [2.95, 0.43, 0.65, 0.32, 2.45, 0.1, 0],
    [0.52, 0.66, 0.54, 0.21, 3.2, 0.14, 0.32],
    [1.82, -0.15, 0.83, 0.055, 2.6, 0.055, -0.18],
    [-1.28, 0.1, 0.72, 0.45, 4.2, 0.09, 0],
    [0.14, -0.02, 0.19, 0.86, 3.4, 0.06, 0.15],
    [-2.1, 0.1, 0.16, 0.92, 3.2, 0.1, 0],
    [-0.2, -0.36, 1.28, 0.045, 1.4, 0.04, 0.08],
    [1.1, -0.95, 1.4, 0.21, 1.3, 0.15, -0.06],
    [-1.52, -0.75, 0.62, 0.15, 2, 0.12, 0.23],
  ]
  const edge = (d: number) => 0.5 - 0.5 * Math.max(-1, Math.min(1, d))
  // A softbox covers a small fraction of the panorama. Evaluate only the
  // columns and rows within its feathered bounds, in the same summation order.
  const values = new Float64Array(width * height)
  const elevation = new Float64Array(height)
  for (let y = 0; y < height; y++) {
    const el = (elevation[y] = (y / height - 0.5) * Math.PI)
    values.fill(
      0.048 + 0.35 * Math.max(0, Math.sin(el)) ** 3,
      y * width,
      (y + 1) * width,
    )
  }
  for (const [a, b, w, h, p, soft, slope] of panels) {
    for (let x = 0; x < width; x++) {
      const az = (x / width - 0.5) * Math.PI * 2
      const u = ((az - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI
      if (Math.abs(u) >= w + soft) continue
      const intensity = p * edge((Math.abs(u) - w) / soft)
      const center = b + u * slope
      const lo = Math.max(
        0,
        Math.floor(((center - h - soft) / Math.PI + 0.5) * height),
      )
      const hi = Math.min(
        height,
        Math.ceil(((center + h + soft) / Math.PI + 0.5) * height),
      )
      for (let y = lo; y < hi; y++) {
        const v = elevation[y] - b - u * slope
        values[y * width + x] +=
          intensity * edge((Math.abs(v) - h) / soft) * (1 + (0.48 * v) / h)
      }
    }
  }
  for (let i = 0; i < values.length; i++) {
    const k = 4 * i
    pixels[k] = pixels[k + 1] = pixels[k + 2] = DataUtils.toHalfFloat(values[i])
    pixels[k + 3] = 15360
  }
  const map = new DataTexture(pixels, width, height, RGBAFormat, HalfFloatType)
  map.mapping = EquirectangularReflectionMapping
  map.magFilter = map.minFilter = LinearFilter
  map.needsUpdate = true
  return map
}
