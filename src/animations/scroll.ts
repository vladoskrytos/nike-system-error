import Lenis from 'lenis'
import 'lenis/dist/lenis.css'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { analysis } from '../store/analysis'

export function connectScroll(hero: HTMLElement) {
  gsap.registerPlugin(ScrollTrigger)
  gsap.ticker.lagSmoothing(0)
  analysis.hero = hero
  const lenis = new Lenis({ autoRaf: false, lerp: 0.115 })
  // Native touch and keyboard scrolling already drive ScrollTrigger. Run
  // Lenis' interpolation only while it has wheel input to consume.
  let running = false
  const tick = (seconds: number) => {
    const now = seconds * 1000
    lenis.time = Math.max(lenis.time, now - 50)
    lenis.raf(now)
    if (lenis.isScrolling !== 'smooth') {
      gsap.ticker.remove(tick)
      running = false
    }
  }
  // virtual-scroll is emitted before Lenis decides how to handle the event.
  // Wait until it has started its tween before waking a sleeping GSAP ticker.
  const wake = () => {
    if (running || lenis.isScrolling !== 'smooth') return
    running = true
    lenis.time = gsap.ticker.time * 1000
    gsap.ticker.add(tick)
  }
  lenis.on('virtual-scroll', () => queueMicrotask(wake))
  lenis.on('scroll', ScrollTrigger.update)
  const sync = (self: ScrollTrigger) => {
    // Keep the first three 480svh tracks intact. Lab 160svh, finale 480svh.
    analysis.target = self.progress * (4 + 1 / 3)
    analysis.invalidate()
  }
  const trigger = ScrollTrigger.create({
    trigger: hero.parentElement!,
    start: 'top top',
    end: 'max',
    onUpdate: sync,
    onRefresh: sync,
  })
  trigger.refresh()
  // Keep the same shot when rotation changes the length of the scroll track.
  const resize = () => {
    // Mobile browser controls can change dvh while the svh track stays fixed.
    const limit = document.documentElement.scrollHeight - innerHeight
    if (Math.abs(limit - trigger.end) <= 1) return
    const position = trigger.progress
    lenis.resize()
    lenis.scrollTo(position * lenis.limit, { immediate: true, force: true })
    ScrollTrigger.refresh()
  }
  window.addEventListener('resize', resize)
  analysis.invalidate()
  analysis.restart = () => {
    lenis.scrollTo(0, { immediate: true, force: true })
    analysis.target = 0
    // Run the existing pose reset for one frame, skipping the reverse journey.
    analysis.progress = 0.00001
    analysis.invalidate()
  }
  return () => {
    window.removeEventListener('resize', resize)
    analysis.restart = () => {}
    trigger.kill()
    gsap.ticker.remove(tick)
    lenis.destroy()
    analysis.hero = null
    analysis.progress = analysis.target = 0
  }
}
