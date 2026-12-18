import { analysis } from '../store/analysis'
import { gsap } from 'gsap'

export function animateHero(root: HTMLElement, play: boolean) {
  const media = gsap.matchMedia()
  media.add(
    '(prefers-reduced-motion: no-preference)',
    () => {
      const title = root.querySelector('h1')!
      if (play) {
        play = false
        const timeline = gsap.timeline({ defaults: { ease: 'power3.out' } })
        timeline
          .from('.stage', { opacity: 0, duration: 0.72 }, 0.06)
          .from('.masthead', { autoAlpha: 0, y: -8, duration: 0.6 }, 0)
          .from(
            '.word',
            { autoAlpha: 0, yPercent: 14, duration: 0.85, stagger: 0.11 },
            0.06,
          )
          .from(
            '.readout',
            { autoAlpha: 0, y: 6, stagger: 0.058, duration: 0.54 },
            0.37,
          )
          .fromTo(
            '.split',
            { opacity: 0.78, x: -9 },
            { opacity: 0, x: 10, duration: 0.2, ease: 'steps(4)' },
            0.67,
          )
          .from('.slice', { x: -8, duration: 0.22, ease: 'steps(3)' }, 0.67)
      }
      const x = gsap.quickTo(title, 'x', { duration: 0.85, ease: 'power3.out' })
      const y = gsap.quickTo(title, 'y', { duration: 0.85, ease: 'power3.out' })
      function move(e: PointerEvent) {
        if (analysis.progress > 0.11 || e.pointerType !== 'mouse' || e.buttons)
          return
        x((0.5 - e.clientX / innerWidth) * 18)
        y((0.5 - e.clientY / innerHeight) * 12)
      }
      function reset() {
        x(0)
        y(0)
      }
      root.addEventListener('pointermove', move)
      root.addEventListener('pointerleave', reset)
      return () => {
        root.removeEventListener('pointermove', move)
        root.removeEventListener('pointerleave', reset)
      }
    },
    root,
  )
  return () => media.revert()
}
