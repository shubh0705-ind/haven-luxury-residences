import { useLayoutEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

export function useCinematicScroll(rootRef) {
  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined

    let media
    const context = gsap.context(() => {
      root.querySelectorAll('[data-cinematic-reveal]').forEach(element => {
        gsap.fromTo(element,
          { autoAlpha: 0, y: 30 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.9,
            ease: 'power3.out',
            scrollTrigger: { trigger: element, start: 'top 88%', once: true }
          }
        )
      })

      root.querySelectorAll('[data-cinematic-parallax]').forEach(image => {
        const frame = image.closest('.architecture-image') || image.parentElement
        gsap.fromTo(image,
          { yPercent: -5, scale: 1.04 },
          {
            yPercent: 5,
            scale: 1.12,
            ease: 'none',
            scrollTrigger: { trigger: frame, start: 'top bottom', end: 'bottom top', scrub: 0.75 }
          }
        )
      })

      const progress = root.querySelector('.site-scroll-progress')
      if (progress) {
        gsap.to(progress, {
          scaleX: 1,
          ease: 'none',
          scrollTrigger: { trigger: root, start: 'top top', end: 'bottom bottom', scrub: true }
        })
      }

      media = gsap.matchMedia()
      media.add('(min-width: 900px) and (prefers-reduced-motion: no-preference)', () => {
        const viewport = root.querySelector('.gallery-viewport')
        const track = root.querySelector('.gallery-track')
        if (!viewport || !track) return undefined

        const distance = () => Math.max(0, track.scrollWidth - viewport.clientWidth)
        if (distance() < 80) return undefined

        const tween = gsap.to(track, {
          x: () => -distance(),
          ease: 'none',
          scrollTrigger: {
            trigger: viewport,
            start: 'top top+=82',
            end: () => `+=${Math.max(1, distance())}`,
            pin: viewport,
            scrub: 0.85,
            anticipatePin: 1,
            invalidateOnRefresh: true
          }
        })
        return () => { tween.scrollTrigger?.kill(); tween.kill() }
      })

      ScrollTrigger.refresh()
    }, root)

    return () => {
      media?.revert()
      context.revert()
    }
  }, [rootRef])
}
