import { MathUtils, Vector3, type Mesh, type Camera } from 'three'
import { analysis, ease, scanAt } from '../store/analysis'

// p, camera distance, camera x/y, focus x/y (shoe lengths), pitch, yaw, roll
const stops = [
  [0, 7, 0, 0, 0, 0, 0.07, 0.11, 0],
  [0.155, 6.1, 0.42, 0.16, -0.043, 0.005, 0.14, -0.27, 0.03],
  [0.345, 3.96, 0.79, -0.56, 0.034, -0.006, -0.8, -0.25, -0.32],
  [0.535, 4.03, -0.44, 0.22, -0.043, 0.005, 0.02, 0.14, -0.19],
  [0.715, 3.84, -0.72, 0.96, -0.093, -0.012, 0.86, 0.37, 0.09],
  [0.894, 5.91, 0.37, 0.23, -0.063, 0.012, 0.22, 0.46, 0.18],
  [1, 6.48, 0.49, 0.08, -0.106, -0.056, 0.16, 0.36, 0.25],
]

export function getPose(p: number, values: number[]) {
  let i = 1
  while (i < stops.length - 1 && p > stops[i][0]) i++
  const a = stops[i - 1],
    b = stops[i],
    t = ease(p, a[0], b[0])
  for (let j = 1; j < b.length; j++) values[j] = MathUtils.lerp(a[j], b[j], t)
}

// Vertex IDs for this GLB. Keep line tips on the scanned surface at any aspect ratio.
const notes = [
  [
    [146194, 'Structure analysis'],
    [200410, 'Surface mapping'],
  ],
  [
    [139042, 'Structure analysis'],
    [48859, 'Geometry verified'],
  ],
  [
    [8200, 'Surface mapping'],
    [198555, 'Material scan'],
  ],
  [
    [11070, 'Material scan'],
    [195268, 'Structure analysis'],
  ],
  [
    [17749, 'Geometry verified'],
    [200410, 'Material: Unknown'],
  ],
] as const

export function makeDisplay() {
  const root = analysis.panel!
  const hero = analysis.hero!
  const point = new Vector3()
  const status = root.querySelector<HTMLElement>('[data-state]')!
  const alarm = root.querySelector<HTMLElement>('.alarm')!
  const percent = root.querySelector<HTMLElement>('.scan-number')!
  const line = root.querySelector<HTMLElement>('.scan-track i')!
  const pins = Array.from(
    root.querySelectorAll<HTMLElement>('.callout'),
    (node) => ({
      node,
      tag: node.querySelector<HTMLElement>('.label')!,
      dot: node.querySelector('g')!,
      path: node.querySelector('path')!,
      id: node.querySelector('b')!,
      text: node.querySelector('span')!,
    }),
  )
  let wasReduced = false,
    last = -1,
    previousWidth = 0,
    previousHeight = 0,
    previousFault = false
  return function draw(
    progress: number,
    mesh: Mesh,
    camera: Camera,
    w: number,
    h: number,
    reduced: boolean,
    fault: boolean,
  ) {
    if (
      reduced === wasReduced &&
      last === progress &&
      w === previousWidth &&
      h === previousHeight &&
      fault === previousFault
    )
      return
    wasReduced = reduced
    // Once completely faded, none of the labels or projected anchors move.
    if (last > 1.065 && progress > 1.065) return
    last = progress
    const p = Math.min(1, progress)
    previousWidth = w
    previousHeight = h
    previousFault = fault
    const mobile = w <= h
    const exit = ease(p, 0, 0.125)
    hero.style.setProperty('--exit', (reduced ? 0 : -105 * exit) + 'vw')
    hero.style.setProperty('--title', String(1 - ease(p, 0.025, 0.11)))
    hero.style.setProperty('--home', String(1 - ease(p, 0, 0.082)))
    hero.toggleAttribute('data-scanning', p > 0)
    root.setAttribute('aria-hidden', String(p < 0.09 || progress > 1.05))
    root.style.opacity = String(
      ease(p, 0.07, 0.155) * (1 - ease(progress, 1, 1.065)),
    )
    if (progress > 1.065) return
    const detail = ease(p, 0.16, 0.3) * (1 - ease(p, 0.745, 0.89))
    root.style.setProperty(
      '--heading',
      String(1 - (mobile ? 0 : 0.32) * detail),
    )
    const scan = scanAt(p)
    const number = String(Math.floor(100 * scan)).padStart(3, '0') + '%'
    if (percent.textContent !== number) percent.textContent = number
    line.style.transform = 'scaleX(' + scan + ')'
    root.style.setProperty('--ruler', scan * 100 + '%')
    const state = scan === 1 ? 'Geometry verified' : 'Scan initiated'
    if (status.textContent !== state) status.textContent = state
    alarm.style.opacity = String(ease(p, 0.912, 0.963))
    root.toggleAttribute('data-fault', fault)
    const cuts = [0.11, 0.252, 0.438, 0.625, 0.812, 0.93]
    let k = 0
    while (k < 4 && p >= cuts[k + 1]) k++
    const alpha =
      ease(p, cuts[k], cuts[k] + 0.025) *
      (1 - ease(p, cuts[k + 1] - 0.025, cuts[k + 1]))
    pins.forEach(({ node, tag, dot, path, id, text }, i) => {
      if (mobile && i === 1) return
      const [index, caption] = notes[k][i]
      const anchor = mobile && k === 1 ? 48859 : index
      point
        .fromBufferAttribute(mesh.geometry.attributes.position, anchor)
        .applyMatrix4(mesh.matrixWorld)
        .project(camera)
      const x = ((point.x + 1) * w) / 2,
        y = ((1 - point.y) * h) / 2
      const edge = Math.min(x, w - x, y, h - y)
      node.style.opacity = String(alpha * ease(edge, 0, 24))
      if (!alpha) return
      const tx = mobile ? w * 0.055 : w * (i ? 0.915 : 0.085)
      const ty =
        h *
        (mobile ? 0.737 : i ? 0.264 - 0.099 * detail : 0.685 + 0.095 * detail)
      tag.style.left = tx + 'px'
      tag.style.top = ty + 'px'
      const dy = ty - 8
      const bend = tx + (x - tx) * 0.58
      path.setAttribute('d', `M${tx} ${dy}H${bend}L${x} ${y}`)
      dot.setAttribute('transform', `translate(${x} ${y})`)
      if (
        text.textContent !== caption ||
        !id.textContent?.includes('0' + (k + 1))
      ) {
        id.textContent = '[ 0' + (k + 1) + ' · ' + (i ? 'B' : 'A') + ' ]'
        text.textContent = caption
      }
    })
  }
}
