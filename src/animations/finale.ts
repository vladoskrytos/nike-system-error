import { gsap } from 'gsap'
import { analysis } from '../store/analysis'

export const finale = { seek: (_progress: number) => {} }

export function connectFinale(root: HTMLElement) {
  const button = root.querySelector('button')!
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const get = gsap.utils.selector(root)
  const timeline = gsap
    .timeline({ paused: true, defaults: { ease: 'power2.out' } })
    .to(get('.final-head'), { opacity: 1, duration: 0.19 }, 0.37)
    .fromTo(
      get('.reveal-title span'),
      { opacity: 0, yPercent: 28 },
      { opacity: 1, yPercent: 0, duration: 0.21, stagger: 0.055 },
      0.54,
    )
    .to(get('.final-message'), { opacity: 1, duration: 0.16 }, 0.76)
    .to(get('.final-end,.final-footer'), { opacity: 1, duration: 0.15 }, 0.85)

  finale.seek = (p) => {
    timeline.progress(p)
    root.setAttribute('aria-hidden', String(p < 0.4))
    button.disabled = p < 0.93
  }

  let reset: gsap.core.Timeline | undefined
  const replay = () => {
    const hero = analysis.hero
    if (!hero || reset?.isActive()) return
    const duration = motion.matches ? 0 : 0.24
    reset = gsap
      .timeline()
      .to(hero, { opacity: 0, duration })
      .call(() => {
        analysis.restart()
        hero.querySelector<HTMLButtonElement>('.lab-reset')?.click()
        const canvas = hero.querySelector('canvas')
        canvas?.dispatchEvent(new Event('resetview'))
        canvas?.focus({ preventScroll: true })
      })
      .to(hero, { opacity: 1, duration, clearProps: 'opacity' }, '+=0.06')
  }
  button.addEventListener('click', replay)
  return () => {
    timeline.kill()
    reset?.kill()
    button.removeEventListener('click', replay)
    finale.seek = () => {}
  }
}
