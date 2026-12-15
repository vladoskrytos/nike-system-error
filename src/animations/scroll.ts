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
    // Keep the first three 480svh tracks intact. The lab adds 160svh.
    analysis.target = self.progress * (3 + 1 / 3)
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
  return () => {
    trigger.kill()
    gsap.ticker.remove(tick)
    lenis.destroy()
    analysis.hero = null
    analysis.progress = analysis.target = 0
  }
}
