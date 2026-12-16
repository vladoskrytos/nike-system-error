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
  const tick = (seconds: number) => lenis.raf(seconds * 1000)
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add(tick)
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
  analysis.restart = () => {
    lenis.scrollTo(0, { immediate: true, force: true })
    analysis.target = 0
    // Run the existing pose reset for one frame, skipping the reverse journey.
    analysis.progress = 0.00001
    analysis.invalidate()
  }
  return () => {
    analysis.restart = () => {}
    trigger.kill()
    gsap.ticker.remove(tick)
    lenis.destroy()
    analysis.hero = null
    analysis.progress = analysis.target = 0
  }
}
