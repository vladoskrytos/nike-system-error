import { gsap } from 'gsap'
import type { BootResources, Entrance } from '../store/boot'

// Snapshot DOM only during the wipe. Each band has a full-size, aligned inner surface.
function splitScreen(root: HTMLElement) {
  const surface = root.querySelector<HTMLElement>('.boot-screen')!
  const holder = root.querySelector<HTMLElement>('.boot-bands')!
  const count = 10
  for (let i = 0; i < count; i++) {
    const band = document.createElement('div')
    const copy = surface.cloneNode(true) as HTMLElement
    band.style.height = 100 / count + '%'
    copy.style.height = count * 100 + '%'
    copy.style.top = -i * 100 + '%'
    band.append(copy)
    holder.append(band)
  }
  surface.style.visibility = 'hidden'
  return holder.children
}

export function runBoot(
  root: HTMLElement,
  resources: BootResources,
  enter: (mode: Entrance) => void,
  finish: () => void,
) {
  const select = gsap.utils.selector(root)
  const button = root.querySelector<HTMLButtonElement>('.boot-skip')!
  const counter = root.querySelector<HTMLElement>('.boot-count span')!
  const track = root.querySelector<HTMLElement>('.boot-track')!
  const fill = track.firstElementChild as HTMLElement
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const lock = document.documentElement.style.overflow
  document.documentElement.style.overflow = 'hidden'
  let target = 0,
    shown = -1,
    stopped = false,
    skipped = false,
    waiting = false
  let watchdog = 0
  const progress = { limit: 0 }
  const timeline = gsap.timeline({
    paused: true,
    defaults: { ease: 'power2.out' },
  })
  let wipe: gsap.core.Tween | undefined
  function display(n: number) {
    const value = Math.floor(n)
    if (value === shown) return
    shown = value
    counter.textContent = String(value)
    counter.dataset.counter = String(value)
    track.setAttribute('aria-valuenow', String(value))
    fill.style.transform = 'scaleX(' + value / 100 + ')'
  }
  function update() {
    display(Math.min(target, progress.limit))
  }
  function done() {
    if (stopped) return
    stopped = true
    finish()
  }
  function error() {
    if (stopped) return
    stopped = true
    timeline.kill()
    wipe?.kill()
    root.classList.add('boot-error')
    root.querySelector<HTMLElement>('.boot-retry')!.hidden = false
    enter('failed')
  }
  function skip() {
    if (stopped) return
    skipped = true
    timeline.kill()
    wipe?.kill()
    if (target === 100) {
      enter('instant')
      done()
      return
    }
    root.classList.add('boot-static')
    display(target)
  }
  function reveal() {
    button.hidden = true
    enter('reveal')
    const bands = splitScreen(root)
    wipe = gsap.to(bands, {
      xPercent: (i) => (i % 2 === 0 ? -104 : 104),
      duration: 0.62,
      stagger: { each: 0.034, from: 'center' },
      ease: 'power3.inOut',
      onComplete: done,
    })
  }
  // The timeline can pace progress, but never advance beyond real resource events.
  timeline
    .from(
      select('.boot-head,.boot-target,.boot-console'),
      { opacity: 0, duration: 0.42, stagger: 0.06 },
      0.04,
    )
    .from(
      select('.boot-count'),
      { opacity: 0, yPercent: 7, duration: 0.44 },
      0.14,
    )
    .from(
      select('li').slice(0, 4),
      { autoAlpha: 0, x: -8, stagger: 0.34, duration: 0.24 },
      0.16,
    )
    .to(
      progress,
      { limit: 96, duration: 1.55, ease: 'power1.inOut', onUpdate: update },
      0.14,
    )
    .set(counter, { className: 'pulse' }, 1.1)
    .set(counter, { className: '' }, 1.21)
    .call(
      () => {
        if (target < 100) {
          waiting = true
          timeline.pause()
        }
      },
      [],
      1.7,
    )
    .to(progress, { limit: 100, duration: 0.2, onUpdate: update }, 1.7)
    .from(select('li:last-child'), { autoAlpha: 0, duration: 0.19 }, 1.81)
    .to(
      select('.boot-count'),
      { opacity: 0, yPercent: -6, duration: 0.14 },
      2.02,
    )
    .from(
      select('.boot-fault'),
      { autoAlpha: 0, scale: 0.96, duration: 0.19 },
      2.12,
    )
    .set(select('.fault-type'), { className: 'fault-type disrupted' }, 2.15)
    .fromTo(
      select('.fault-type'),
      { x: -7 },
      { x: 0, ease: 'steps(3)', duration: 0.17 },
      2.15,
    )
    .set(select('.fault-type'), { className: 'fault-type' }, 2.38)
    .from(select('.fault-caption'), { opacity: 0, y: 5, duration: 0.22 }, 2.24)
    .call(reveal, [], 2.79)
  function preference() {
    if (motion.matches) skip()
  }
  function monitor() {
    clearTimeout(watchdog)
    if (!stopped && target < 100 && !document.hidden)
      watchdog = window.setTimeout(error, 45000)
  }
  function receive(n: number) {
    if (stopped) return
    clearTimeout(watchdog)
    if (n < 0) {
      error()
      return
    }
    target = n
    monitor()
    if (skipped) {
      display(n)
      if (n === 100) skip()
      return
    }
    update()
    if (waiting && n === 100) {
      waiting = false
      timeline.play()
    }
  }
  document.addEventListener('visibilitychange', monitor)
  const unsubscribe = resources.subscribe(receive)
  button.addEventListener('click', skip)
  motion.addEventListener('change', preference)
  Promise.all([
    document.fonts.load('500 14px Plex'),
    document.fonts.load('400 120px Archivo'),
  ]).then(resources.fontsLoaded, resources.fail)
  if (motion.matches) skip()
  else if (!stopped) timeline.play()
  return () => {
    stopped = true
    clearTimeout(watchdog)
    document.removeEventListener('visibilitychange', monitor)
    unsubscribe()
    timeline.kill()
    wipe?.kill()
    button.removeEventListener('click', skip)
    motion.removeEventListener('change', preference)
    document.documentElement.style.overflow = lock
  }
}
