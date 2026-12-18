// One instance per page. Progress is weighted by task, not elapsed time.
export function createBoot(onError: () => void) {
  let value = 0
  let frame = false,
    fonts = false
  const listeners = new Set<(n: number) => void>()
  function publish(next: number) {
    if (value < 0 || (next >= 0 && next <= value)) return
    value = next
    listeners.forEach((fn) => fn(next))
  }
  return {
    subscribe(fn: (n: number) => void) {
      listeners.add(fn)
      fn(value)
      return () => {
        listeners.delete(fn)
      }
    },
    engine: () => publish(12),
    bytes: (e: ProgressEvent) => {
      if (e.lengthComputable && e.total)
        publish(12 + Math.floor((66 * e.loaded) / e.total))
    },
    decoded: () => publish(87),
    rendered: () => {
      frame = true
      publish(fonts ? 100 : 94)
    },
    fontsLoaded: () => {
      fonts = true
      if (frame) publish(100)
    },
    fail: () => {
      publish(-1)
      onError()
    },
  }
}
export type BootResources = ReturnType<typeof createBoot>
export type Entrance = 'waiting' | 'reveal' | 'instant' | 'failed'
