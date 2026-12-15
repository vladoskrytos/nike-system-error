import { BufferAttribute, BufferGeometry, Vector3 } from 'three'

// The optimized GLB is one uniformly scaled, indexed mesh. Points are children
// of that mesh so attributes, the scan and the solid use the same local space.
export function sampleSurface(source: BufferGeometry, count: number) {
  const pos = source.getAttribute('position'),
    normal = source.getAttribute('normal')
  const color = source.getAttribute('color'),
    uv = source.getAttribute('uv')
  const index = source.getIndex()
  if (!index || !normal || !uv) throw new Error('Surface attributes missing')
  const ids = index.array
  const area = new Float64Array(ids.length / 3)
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3()
  let total = 0
  for (let f = 0; f < area.length; f++) {
    a.fromBufferAttribute(pos, ids[3 * f])
    b.fromBufferAttribute(pos, ids[3 * f + 1]).sub(a)
    c.fromBufferAttribute(pos, ids[3 * f + 2]).sub(a)
    area[f] = total += b.cross(c).length()
  }

  let state = 7001,
    phase = 0.138
  function random() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    return state / 4294967296
  }
  const base = new Float32Array(count * 3),
    dest = new Float32Array(count * 3)
  const normals = new Int16Array(count * 3),
    tex = new Uint16Array(count * 2)
  const seeds = new Uint8Array(count * 4)

  for (let i = 0; i < count; i++) {
    // A golden-ratio walk through the cumulative area distribution gives
    // consistent coverage even for short prefixes on low end devices.
    phase = (phase + 0.6180339887498949) % 1
    let lo = 0,
      hi = area.length - 1
    while (lo < hi) {
      const mid = (lo + hi) >>> 1
      if (area[mid] < phase * total) lo = mid + 1
      else hi = mid
    }
    const j = 3 * lo,
      A = ids[j],
      B = ids[j + 1],
      C = ids[j + 2]
    let s = random(),
      t = random()
    if (s + t > 1) {
      s = 1 - s
      t = 1 - t
    }
    const r = 1 - s - t,
      offset = i * 3
    a.fromBufferAttribute(pos, A)
      .multiplyScalar(r)
      .addScaledVector(b.fromBufferAttribute(pos, B), s)
      .addScaledVector(c.fromBufferAttribute(pos, C), t)
    a.toArray(base, offset)
    b.fromBufferAttribute(normal, A)
      .multiplyScalar(r)
      .addScaledVector(c.fromBufferAttribute(normal, B), s)
      .addScaledVector(c.fromBufferAttribute(normal, C), t)
      .normalize()
    normals[offset] = Math.round(b.x * 32767)
    normals[offset + 1] = Math.round(b.y * 32767)
    normals[offset + 2] = Math.round(b.z * 32767)
    tex[2 * i] = 65535 * (uv.getX(A) * r + uv.getX(B) * s + uv.getX(C) * t)
    tex[2 * i + 1] = 65535 * (uv.getY(A) * r + uv.getY(B) * s + uv.getY(C) * t)
    seeds[4 * i] = random() * 256
    seeds[4 * i + 1] = random() * 256
    seeds[4 * i + 2] = random() * 256
    seeds[4 * i + 3] = color
      ? 255 * (color.getX(A) * r + color.getX(B) * s + color.getX(C) * t)
      : 255

    // Form a folded annulus of interlaced streams. Adjacent parts of the
    // shoe travel together, with thinner threads and a diffuse outer veil.
    const lane = Math.floor(random() * 9)
    const angle =
      Math.atan2(1.95 * (a.y + 0.115), a.z) +
      1.08 +
      lane * 0.32 +
      0.38 * (random() - 0.5)
    const spread = random() < 0.19 ? 0.32 : 0.044
    const fuzz = (random() + random() + random() - 1.5) * spread
    const fold = angle * 3 + lane * 1.72
    const radius =
      0.91 +
      0.18 * Math.sin(fold) +
      0.115 * Math.sin(7 * angle - lane) +
      0.032 * Math.sin(17 * angle + 0.8 * lane) +
      fuzz +
      0.036 * (lane - 4)
    const depth =
      0.43 * Math.cos(fold) + 0.13 * Math.sin(angle * 5 - lane) + fuzz
    dest[offset] = depth
    dest[offset + 1] =
      0.765 * radius * Math.sin(angle) +
      0.09 * Math.sin(2 * angle + lane * 0.38)
    dest[offset + 2] = 1.36 * radius * Math.cos(angle) + 0.19 * Math.sin(fold)
  }
  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(base, 3))
  geo.setAttribute('aTarget', new BufferAttribute(dest, 3))
  geo.setAttribute('normal', new BufferAttribute(normals, 3, true))
  geo.setAttribute('uv', new BufferAttribute(tex, 2, true))
  geo.setAttribute('aSeeds', new BufferAttribute(seeds, 4, true))
  return geo
}
