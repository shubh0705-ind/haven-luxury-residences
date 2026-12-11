import React, { useEffect, useRef } from 'react'
import gsap from 'gsap'

export default function Preloader({ onComplete }) {
  const overlayRef = useRef(null)
  const progressRef = useRef(null)

  useEffect(() => {
    const overlay = overlayRef.current
    if (!overlay) return undefined

    let active = true
    let exiting = false
    let timeline
    const poster = new Image()
    poster.src = '/images/villa-exterior.webp'
    const posterReady = typeof poster.decode === 'function'
      ? poster.decode().catch(() => undefined)
      : Promise.resolve()
    const fontsReady = document.fonts?.ready || Promise.resolve()

    const exit = () => {
      if (!active || exiting) return
      exiting = true
      timeline = gsap.timeline({ onComplete: () => onComplete(false) })
      timeline
        .to(progressRef.current, { scaleX: 1, duration: 0.28, ease: 'power2.out' })
        .to(overlay, { yPercent: -105, duration: 0.78, ease: 'power4.inOut' }, '+=0.06')
    }

    const safetyTimer = window.setTimeout(exit, 1300)
    Promise.allSettled([posterReady, fontsReady]).then(() => {
      if (!active) return
      window.clearTimeout(safetyTimer)
      exit()
    })

    return () => {
      active = false
      window.clearTimeout(safetyTimer)
      timeline?.kill()
    }
  }, [onComplete])

  return <div className="preloader" ref={overlayRef} role="status" aria-live="polite" aria-label="Loading HAVEN experience">
    <div className="preloader-content">
      <div className="preloader-mark" aria-hidden="true"><span/><span/><span/></div>
      <div className="preloader-wordmark">HAVEN</div>
      <div className="preloader-subtitle">PRIVATE RESIDENCE · GOA</div>
      <div className="preloader-rule"><span ref={progressRef}/></div>
      <p>PREPARING YOUR EXPERIENCE</p>
    </div>
  </div>
}
