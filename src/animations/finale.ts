import { gsap } from 'gsap'
import { analysis } from '../store/analysis'

export const finale = { seek: (_progress: number) => {} }
export function connectFinale(root: HTMLElement) {
  const get = gsap.utils.selector(root)
  const boot = get('.reboot')[0]
  const count = boot.querySelector('output')!
  const button = root.querySelector('button')!
  const state = { value: 0 }
  const timeline = gsap
    .timeline({ paused: true, defaults: { ease: 'power2.inOut' } })
    .to(boot, { opacity: 1, duration: 0.115 }, 0.015)
    .to(state, { value: 100, ease: 'none', duration: 0.185 }, 0.103)
    .to(boot, { opacity: 0, duration: 0.115 }, 0.32)
    .fromTo(
      get('.reveal-title'),
      {
        opacity: 0,
        yPercent: matchMedia('(prefers-reduced-motion: reduce)').matches
          ? 0
          : 25,
      },
      { opacity: 1, yPercent: 0, duration: 0.22 },
      0.61,
    )
    .to(get('.final-meta'), { opacity: 1, duration: 0.16 }, 0.74)
    .to(get('.final-end'), { opacity: 1, duration: 0.12 }, 0.865)
    .set({}, {}, 1)
  finale.seek = (p) => {
    timeline.progress(p)
    const percent = Math.round(state.value)
    count.textContent = percent + '%'
    boot.style.setProperty('--charge', String(state.value / 100))
    boot.classList.toggle(
      'fault',
      (p > 0.11 && p < 0.132) || (p > 0.297 && p < 0.315),
    )
    root.setAttribute('aria-hidden', String(p < 0.08))
    button.disabled = p < 0.94
  }
  let reset: gsap.core.Timeline | undefined
  const restart = () => {
    const hero = analysis.hero
    if (!hero || reset?.isActive()) return
    const duration = matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 0
      : 0.24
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
  button.addEventListener('click', restart)
  return () => {
    timeline.kill()
    reset?.kill()
    button.removeEventListener('click', restart)
    finale.seek = () => {}
  }
}
