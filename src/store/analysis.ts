// Shared by the DOM and the single R3F root. No React renders while scrubbing.
export const finaleStart = 10 / 3
export const handoff = 0.36

export const analysis = {
  restart: () => {},
  target: 0,
  progress: 0,
  invalidate: () => {},
  panel: null as HTMLElement | null,
  hero: null as HTMLElement | null,
}
export const ease = (p: number, a: number, b: number) => {
  const t = Math.max(0, Math.min(1, (p - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
export const scanAt = (p: number) =>
  Math.max(0, Math.min(1, (p - 0.135) / 0.735))
