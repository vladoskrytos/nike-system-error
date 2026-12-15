// Future sections opt in. No scroll listeners or animation on the inspection screen.
export async function connectScroll() {
  const [{ gsap }, { ScrollTrigger }, { default: Lenis }] = await Promise.all([
    import('gsap'),
    import('gsap/ScrollTrigger'),
    import('lenis'),
  ])
  gsap.registerPlugin(ScrollTrigger)
  const lenis = new Lenis({ autoRaf: false })
  const tick = (seconds: number) => lenis.raf(seconds * 1000)
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add(tick)
  return () => {
    gsap.ticker.remove(tick)
    lenis.destroy()
  }
}
