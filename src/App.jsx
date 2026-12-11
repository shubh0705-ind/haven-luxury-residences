import React, { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useMotionValueEvent, useReducedMotion, useScroll } from 'framer-motion'
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, BedDouble, Check, Expand,
  Home, Mail, MapPin, Menu, Moon, Play, Plus, Ruler, Sun, Waves, X, Phone
} from 'lucide-react'
import { siteConfig, whatsappUrl } from './config/site'
import { useCinematicScroll } from './animation/useCinematicScroll'
import Preloader from './components/Preloader'

const VillaExperience = lazy(() => import('./components/VillaExperience'))
const VillaHeroScene = lazy(() => import('./components/VillaHeroScene'))

function DeferredVillaExperience() {
  const hostRef = useRef(null)
  const [shouldLoad, setShouldLoad] = useState(false)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return undefined
    if (!('IntersectionObserver' in window)) {
      setShouldLoad(true)
      return undefined
    }

    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setShouldLoad(true)
        observer.disconnect()
      }
    }, { rootMargin: '320px 0px' })

    observer.observe(host)
    return () => observer.disconnect()
  }, [])

  return <div ref={hostRef}>
    {shouldLoad
      ? <Suspense fallback={<div className="villa-3d-loading-shell" role="status">Loading interactive 3D experience…</div>}>
          <VillaExperience/>
        </Suspense>
      : <div className="villa-3d-loading-shell">The interactive 3D experience will load as you reach this section.</div>}
  </div>
}

const A = '/images/'
const specIcons = { BEDROOMS: BedDouble, 'PRIVATE POOL': Waves, 'BUILT-UP AREA': Ruler, LEVELS: Home }
const scenes = [
  { id: 'exterior', label: 'Exterior', category: 'THE RESIDENCE', image: `${A}villa-exterior.webp`, description: 'A sculptural composition of glass, natural stone and warm timber, set within a private tropical landscape.' },
  { id: 'living', label: 'Living room', category: 'INTERIORS', image: `${A}living-room.webp`, description: 'Open-plan living framed by full-height glazing, tactile finishes and a calm, layered material palette.' },
  { id: 'kitchen', label: 'Kitchen & dining', category: 'INTERIORS', image: `${A}kitchen.webp`, description: 'A considered gathering space with natural textures, warm light and effortless connection to the garden.' },
  { id: 'bedroom', label: 'Master suite', category: 'PRIVATE SPACES', image: `${A}bedroom.webp`, description: 'A quiet retreat shaped around soft materials, warm timber and a sense of stillness.' },
  { id: 'garden', label: 'Pool & garden', category: 'OUTDOOR LIVING', image: `${A}pool-garden.webp`, description: 'A resort-like landscape where the pool, planting and outdoor lounge become part of everyday life.' }
]

function Reveal({ children, className = '', delay = 0 }) {
  const reduce = useReducedMotion()
  return <motion.div
    className={className}
    initial={reduce ? false : { opacity: 0, y: 30 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: .16 }}
    transition={{ duration: .75, delay, ease: [0.22, 1, 0.36, 1] }}
  >{children}</motion.div>
}

function Brand() {
  return <a className="brand" href="#home" aria-label={siteConfig.name + ' home'}>
    {siteConfig.logoUrl
      ? <img className="brand-client-logo" src={siteConfig.logoUrl} alt={siteConfig.name}/>
      : <><span className="brand-symbol"><span/><span/><span/></span><span className="brand-type">{siteConfig.name}<small>PRIVATE RESIDENCE · {siteConfig.area.toUpperCase()}</small></span></>}
  </a>
}

function Header({ onEnquire }) {
  const [menu, setMenu] = useState(false)
  const { scrollY } = useScroll()
  const [scrolled, setScrolled] = useState(() => scrollY.get() > 72)
  useMotionValueEvent(scrollY, 'change', latest => setScrolled(latest > 72))
  const links = [['The villa', '#villa'], ['Architecture', '#architecture'], ['3D tour', '#3d-tour'], ['Interiors', '#interiors'], ['Experiences', '#experiences'], ['Gallery', '#gallery'], ['Location', '#location'], ['Contact', '#contact']]
  return <header className={scrolled ? 'header header-scrolled' : 'header'}>
    <Brand/>
    <nav id="primary-navigation" className={`nav ${menu ? 'nav-open' : ''}`}>
      {links.map(([label, href]) => <a key={href} href={href} onClick={() => setMenu(false)}>{label}</a>)}
      <button className="nav-mobile-enquire" onClick={() => {setMenu(false); onEnquire()}}>Enquire <ArrowUpRight size={15}/></button>
    </nav>
    <button className="header-enquire" onClick={onEnquire}>ENQUIRE NOW <ArrowUpRight size={14}/></button>
    <button className="menu-toggle" onClick={() => setMenu(!menu)} aria-label="Toggle navigation" aria-expanded={menu} aria-controls="primary-navigation">{menu ? <X/> : <Menu/>}</button>
  </header>
}

function PhotoFrame({ src, alt, className = '', onClick, priority = false }) {
  const Element = onClick ? 'button' : 'div'
  return <Element
    className={`photo-frame ${className}`}
    onClick={onClick}
    type={onClick ? 'button' : undefined}
    aria-label={onClick ? alt : undefined}
  >
    <img
      src={src}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding="async"
    />
    <span className="photo-grain"/>
  </Element>
}

function SceneModal({ scene, onClose, onNext, onPrev }) {
  const touchStartX = useRef(null)
  if (!scene) return null
  const index = scenes.findIndex(s => s.id === scene.id)
  return <AnimatePresence>
    <motion.div className="modal-backdrop" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={onClose}>
      <motion.div className="scene-modal" role="dialog" aria-modal="true" aria-label={`${scene.label} gallery view`} initial={{opacity:0, scale:.97, y:18}} animate={{opacity:1,scale:1,y:0}} exit={{opacity:0,scale:.98,y:10}} onClick={e=>e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close gallery"><X/></button>
        <div className="modal-image"
          onTouchStart={event => { touchStartX.current = event.changedTouches[0]?.clientX ?? null }}
          onTouchEnd={event => {
            const endX = event.changedTouches[0]?.clientX
            if (touchStartX.current === null || typeof endX !== 'number') return
            const delta = endX - touchStartX.current
            if (Math.abs(delta) > 48) delta < 0 ? onNext() : onPrev()
            touchStartX.current = null
          }}
        ><img src={scene.image} alt={scene.label}/><div className="modal-image-shade"/></div>
        <div className="modal-copy">
          <div className="eyebrow">{scene.category}</div>
          <h2>{scene.label}</h2>
          <p>{scene.description}</p>
          <div className="modal-controls">
            <span>{String(index + 1).padStart(2,'0')} <i/> {String(scenes.length).padStart(2,'0')}</span>
            <div><button onClick={onPrev} aria-label="Previous scene"><ArrowLeft/></button><button onClick={onNext} aria-label="Next scene"><ArrowRight/></button></div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  </AnimatePresence>
}

function TourVideoModal({ mode, onClose }) {
  const title = 'The HAVEN property film.'
  const sub = 'A cinematic sequence through the exterior, living room, kitchen, master suite and pool garden.'
  return <AnimatePresence>
    {mode && <motion.div className="modal-backdrop tour-backdrop" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={onClose}>
      <motion.div className="tour-modal" role="dialog" aria-modal="true" aria-label={title} initial={{opacity:0, y:18, scale:.985}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:12,scale:.985}} onClick={e=>e.stopPropagation()}>
        <div className="tour-modal-top">
          <div><span className="eyebrow">HAVEN / IMMERSIVE VISUALIZATION</span><h2>{title}</h2><p>{sub}</p></div>
          <button className="modal-close" onClick={onClose} aria-label="Close video tour"><X/></button>
        </div>
        <video className="tour-player" src="/videos/haven-property-film.mp4" poster="/images/villa-exterior.webp" controls autoPlay muted playsInline preload="metadata" />
        <div className="tour-modal-bottom"><span><i/> FULL PROPERTY FILM</span><span>AI-GENERATED ARCHITECTURAL CONCEPT VISUALS</span></div>
      </motion.div>
    </motion.div>}
  </AnimatePresence>
}

function App() {
  const [preloaderVisible, setPreloaderVisible] = useState(() => {
    if (typeof window === 'undefined') return false
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })
  const pageRef = useRef(null)
  useCinematicScroll(pageRef)

  const [night, setNight] = useState(false)
  const [selected, setSelected] = useState(null)
  const [tourVideo, setTourVideo] = useState(null)
  const [enquiryOpen, setEnquiryOpen] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [notificationSent, setNotificationSent] = useState(null)
  const [enquiriesEnabled, setEnquiriesEnabled] = useState(Boolean(import.meta.env.DEV))
  const [form, setForm] = useState({name:'', email:'', phone:'', interest:'Private viewing', message:'', website:''})
  const [heroChapter, setHeroChapter] = useState(0)
  const heroRef = useRef(null)
  const { scrollYProgress: heroScrollProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end end']
  })
  const reduce = useReducedMotion()

  useMotionValueEvent(heroScrollProgress, 'change', progress => {
    const nextChapter = progress < .34 ? 0 : progress < .68 ? 1 : 2
    setHeroChapter(current => current === nextChapter ? current : nextChapter)
  })

  const openScene = scene => setSelected(scene)
  const stepScene = direction => {
    if (!selected) return
    const idx = scenes.findIndex(s => s.id === selected.id)
    setSelected(scenes[(idx + direction + scenes.length) % scenes.length])
  }
  const changeForm = e => setForm({...form, [e.target.name]: e.target.value})
  const submitForm = async e => {
    e.preventDefault()
    setSubmitting(true)
    setSubmitError('')
    try {
      const response = await fetch('/api/inquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(result.message || 'We could not send your enquiry. Please try again.')
      setNotificationSent(result.notificationSent === true)
      setSubmitted(true)
      setForm({name:'', email:'', phone:'', interest:'Private viewing', message:'', website:''})
    } catch (error) {
      setSubmitError(error.message || 'A network error occurred. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }
  const jumpToEnquiry = () => {
    setEnquiryOpen(true)
    setSubmitted(false)
    setSubmitError('')
    setNotificationSent(null)
  }

  useEffect(() => {
    if (!selected && !tourVideo && !enquiryOpen) return
    const closeOnEscape = event => {
      if (event.key === 'Escape') {
        setSelected(null)
        setTourVideo(null)
        setEnquiryOpen(false)
      } else if (selected && event.key === 'ArrowRight') {
        event.preventDefault()
        setSelected(current => {
          const index = scenes.findIndex(scene => scene.id === current?.id)
          return index < 0 ? current : scenes[(index + 1) % scenes.length]
        })
      } else if (selected && event.key === 'ArrowLeft') {
        event.preventDefault()
        setSelected(current => {
          const index = scenes.findIndex(scene => scene.id === current?.id)
          return index < 0 ? current : scenes[(index - 1 + scenes.length) % scenes.length]
        })
      }
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [selected, tourVideo, enquiryOpen])

  useEffect(() => {
    if (import.meta.env.DEV) {
      setEnquiriesEnabled(true)
      return undefined
    }

    let active = true
    fetch('/api/health', { headers: { Accept: 'application/json' } })
      .then(async response => {
        const result = await response.json().catch(() => ({}))
        if (!response.ok || result.status !== 'ok') {
          throw new Error('The enquiry service is not ready.')
        }
        if (active) setEnquiriesEnabled(true)
      })
      .catch(() => {
        if (active) setEnquiriesEnabled(false)
      })

    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!selected && !tourVideo && !enquiryOpen) return undefined

    const dialog = document.querySelector('.modal-backdrop [role="dialog"]')
    if (!dialog) return undefined

    const previouslyFocused = document.activeElement
    const previousOverflow = document.body.style.overflow
    const selector = 'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    const focusable = () => Array.from(dialog.querySelectorAll(selector)).filter(element => !element.hasAttribute('hidden'))
    const elements = focusable()
    ;(elements[0] || dialog).focus()
    document.body.style.overflow = 'hidden'

    const trapTab = event => {
      if (event.key !== 'Tab') return
      const items = focusable()
      if (!items.length) {
        event.preventDefault()
        dialog.focus()
        return
      }
      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    dialog.addEventListener('keydown', trapTab)
    return () => {
      dialog.removeEventListener('keydown', trapTab)
      document.body.style.overflow = previousOverflow
      if (previouslyFocused instanceof HTMLElement && document.contains(previouslyFocused)) {
        previouslyFocused.focus()
      }
    }
  }, [selected, tourVideo, enquiryOpen])

  return <main ref={pageRef} className={night ? 'site night-mode' : 'site'} aria-busy={preloaderVisible}>
    <div className="site-scroll-progress" aria-hidden="true"/>
    {preloaderVisible && <Preloader onComplete={setPreloaderVisible}/>}
    <Header onEnquire={jumpToEnquiry}/>

    <section className="hero hero-immersive" id="home" ref={heroRef}>
      <div className="hero-sticky-stage">
        <Suspense fallback={<div className="hero-scene-loading"><img src="/images/villa-exterior.webp" alt="HAVEN architectural concept villa"/></div>}>
          <VillaHeroScene night={night} scrollProgress={heroScrollProgress}/>
        </Suspense>
        <div className="hero-vignette"/>
        <div className="hero-topline"><span>EXCLUSIVE PRIVATE RESIDENCE</span><span>{siteConfig.area.toUpperCase()} · SCENE 0{heroChapter + 1} / 03</span></div>
        <div className="hero-copy">
          <div className="hero-kicker">A PRIVATE SANCTUARY <span/></div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              className="hero-story"
              key={heroChapter}
              initial={reduce ? false : { opacity: 0, y: 28, filter: 'blur(8px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={reduce ? { opacity: 0 } : { opacity: 0, y: -18, filter: 'blur(6px)' }}
              transition={{ duration: reduce ? .12 : .65, ease: [0.22, 1, 0.36, 1] }}
            >
              {heroChapter === 0 && <>
                <h1>A quieter kind<br/>of <em>extraordinary.</em></h1>
                <p>Contemporary architecture, natural textures and open-air living — composed around the calm of Goa.</p>
              </>}
              {heroChapter === 1 && <>
                <h1>A dialogue<br/>with <em>nature.</em></h1>
                <p>Move closer to a considered composition of warm materials, shaded terraces and garden-facing spaces.</p>
              </>}
              {heroChapter === 2 && <>
                <h1>Room to <em>slow down.</em><br/>Space to reconnect.</h1>
                <p>Follow the light from the residence to the water and the quiet landscape beyond.</p>
              </>}
              <div className="hero-actions">
                <a className="btn-primary" href="#3d-tour">EXPLORE THE VILLA <ArrowUpRight size={15}/></a>
                <button className="btn-play" onClick={()=>setTourVideo('film')}><span><Play size={12} fill="currentColor"/></span> WATCH PROPERTY FILM</button>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="hero-aside"><div className="aside-line"/><span>ARCHITECTURE IN HARMONY WITH NATURE</span></div>
        <div className="hero-tools">
          <button onClick={()=>setNight(false)} className={!night?'active':''} aria-label="Day color treatment"><Sun size={16}/></button>
          <button onClick={()=>setNight(true)} className={night?'active':''} aria-label="Evening color treatment"><Moon size={16}/></button>
          <button onClick={()=>openScene(scenes[0])} aria-label="Open immersive scene"><Expand size={15}/></button>
        </div>
        <div className="hero-bottom">
          <div className="hero-index"><b>0{heroChapter + 1}</b><span><motion.i style={{ scaleX: heroScrollProgress }}/></span><small>03</small></div>
          <div className="hero-scroll">SCROLL TO EXPLORE <ArrowDown size={14}/></div>
          <div className="hero-location"><MapPin size={13}/> {siteConfig.area.toUpperCase()}</div>
        </div>
      </div>
    </section>

    <section className="villa-3d-section section-shell" id="3d-tour">
      <Reveal className="section-label"><span>00</span> INTERACTIVE ARCHITECTURAL STUDY</Reveal>
      <div className="villa-3d-heading">
        <Reveal><h2>Explore the form.<br/><em>Find your perspective.</em></h2></Reveal>
        <Reveal delay={.12}><p>Rotate the conceptual villa, zoom into the massing and switch the lighting mood. This procedural 3D study is an interactive design visualisation, not a measured survey or verified as-built model.</p></Reveal>
      </div>
      <DeferredVillaExperience/>
      <p className="villa-3d-disclosure">CONCEPT MODEL · FINAL DIMENSIONS, MATERIALS AND LAYOUT REQUIRE OWNER / ARCHITECT APPROVAL</p>
    </section>

    <section className="intro section-shell" id="villa">
      <Reveal className="section-label"><span>01</span> THE RESIDENCE</Reveal>
      <div className="intro-grid">
        <Reveal><h2>Architecture that<br/>lets life <em>unfold.</em></h2></Reveal>
        <Reveal delay={.12} className="intro-text"><p>HAVEN is imagined as a private retreat where clean architectural lines meet the softness of the landscape. Expansive glazing draws the garden inward; natural stone and warm timber bring a sense of permanence and calm.</p><div className="intro-actions"><a className="under-link" href="#interiors">EXPLORE THE SPACES <ArrowUpRight size={14}/></a></div></Reveal>
      </div>
      <Reveal className="spec-strip" delay={.08}>
        {siteConfig.specifications.length
          ? siteConfig.specifications.map((item, index) => {
              const SpecIcon = specIcons[item.label] || Home
              return <div key={item.label}><SpecIcon/><strong>{item.value}</strong><span>{item.label}</span></div>
            })
          : <p className="spec-pending">Final residence specifications will be published after verification by the property owner.</p>}
      </Reveal>
    </section>


    <section className="architecture-section section-shell" id="architecture">
      <div className="section-label"><span>02</span> ARCHITECTURE / MATERIAL / LIGHT</div>
      <div className="architecture-layout">
        <div className="architecture-copy" data-cinematic-reveal>
          <span className="eyebrow">THE ARCHITECTURAL IDEA</span>
          <h2>Defined by light.<br/><em>Grounded in nature.</em></h2>
          <p>The HAVEN concept brings together clear horizontal lines, shaded outdoor rooms and a calm relationship between the residence and its garden. The design story is told through proportion, filtered light and a deliberately restrained material direction.</p>
          <div className="architecture-material-list">
            <div><span>01</span><strong>Mineral surfaces</strong><small>A pale, tactile base explored in the current architectural study.</small></div>
            <div><span>02</span><strong>Warm timber</strong><small>Layered screens and soffit accents soften the clean geometry.</small></div>
            <div><span>03</span><strong>Glass and shadow</strong><small>Openings and deep overhangs frame the landscape throughout the day.</small></div>
          </div>
        </div>
        <button className="architecture-image" type="button" onClick={() => openScene(scenes[0])} data-cinematic-reveal aria-label="Open the HAVEN exterior concept image">
          <img src={scenes[0].image} alt="Original HAVEN villa exterior concept with garden-facing glazing" loading="lazy" data-cinematic-parallax/>
          <span className="architecture-image-caption">01 / THE RESIDENCE <Expand size={15}/></span>
        </button>
      </div>
      <p className="architecture-disclosure">CONCEPT ARCHITECTURE AND MATERIAL DIRECTION · FINAL FINISHES AND CONSTRUCTION DETAILS REQUIRE OWNER / ARCHITECT APPROVAL</p>
    </section>

    <section className="interiors section-shell" id="interiors">
      <Reveal className="section-label"><span>03</span> THE INTERIORS</Reveal>
      <div className="interior-heading">
        <Reveal><h2>Spaces made for<br/><em>slowing down.</em></h2></Reveal>
        <Reveal delay={.12}><p>Light moves through the home; textures invite touch; the garden remains part of the view. Each room is designed to feel connected, considered and quietly welcoming.</p></Reveal>
      </div>
      <div className="interior-feature">
        <Reveal className="interior-image-wrap">
          <PhotoFrame src={`${A}living-room.webp`} alt="Open-plan villa living room with warm timber, garden glazing and fireplace" className="interior-photo" onClick={()=>openScene(scenes[1])}/>
          <button className="image-open" onClick={()=>openScene(scenes[1])}><Expand size={15}/> EXPLORE SPACE</button>
        </Reveal>
        <Reveal className="interior-note" delay={.1}>
          <span className="eyebrow">THE LIVING ROOM</span>
          <h3>Open, warm<br/>and effortless.</h3>
          <p>A generous living space opens toward the garden through full-height glass. Soft neutral upholstery, natural timber and considered lighting create a relaxed setting for everyday living.</p>
          <button className="text-arrow" onClick={()=>openScene(scenes[1])}>VIEW LIVING SPACE <ArrowUpRight size={14}/></button>
          <div className="note-count">01 <i/> 03</div>
        </Reveal>
      </div>
      <div className="room-grid">
        {scenes.slice(2, 4).map((s,i)=><Reveal key={s.id} className="room-card" delay={i*.08}>
          <button className="room-photo" onClick={()=>openScene(s)}><img src={s.image} alt={s.label} loading="lazy"/><span><Plus size={17}/></span></button>
          <div className="room-caption"><span>0{i+2} — {s.category}</span><h3>{s.label}</h3></div>
        </Reveal>)}
      </div>
    </section>

    <section className="experience" id="experiences">
      <PhotoFrame src={`${A}pool-garden.webp`} alt="Tropical pool and garden at the villa" className="experience-photo"/>
      <div className="experience-overlay"/>
      <div className="experience-copy">
        <Reveal><span className="eyebrow light">03 — OUTDOOR LIVING</span><h2>Stay close<br/>to <em>the outdoors.</em></h2><p>From slow mornings by the pool to long evenings beneath the palms, the landscape is an extension of the home — never an afterthought.</p><div className="experience-actions"><button className="btn-light" onClick={()=>openScene(scenes[4])}>EXPLORE THE GARDEN <ArrowUpRight size={15}/></button></div></Reveal>
      </div>
      <div className="experience-mark">LANDSCAPE / LIGHT / STILLNESS</div>
    </section>


    <section className="gallery-section" id="gallery">
      <div className="gallery-heading section-shell">
        <div data-cinematic-reveal>
          <div className="section-label"><span>05</span> THE IMAGE COLLECTION</div>
          <h2>Explore the residence<br/><em>from every angle.</em></h2>
        </div>
        <p data-cinematic-reveal>Move through a considered collection of exterior, interior and landscape scenes. Select any frame to open the full image and move through the gallery.</p>
      </div>
      <div className="gallery-viewport" role="region" aria-label="Horizontally scrollable HAVEN image gallery" tabIndex={0}>
        <div className="gallery-track">
          {scenes.map((scene, index) => (
            <button className="gallery-card" type="button" key={scene.id} onClick={() => openScene(scene)} aria-label={`Open ${scene.label} image`}>
              <span className="gallery-card-image"><img src={scene.image} alt={scene.label} loading="lazy" decoding="async"/></span>
              <span className="gallery-card-meta">{scene.category} <i/> {String(index + 1).padStart(2, '0')}</span>
              <strong>{scene.label}</strong>
              <span className="gallery-card-open"><Expand size={15}/></span>
            </button>
          ))}
        </div>
      </div>
      <p className="gallery-disclosure">AI-GENERATED ARCHITECTURAL CONCEPT IMAGERY · NOT VERIFIED PHOTOGRAPHY OF A COMPLETED PROPERTY</p>
    </section>

    <section className="location-section section-shell" id="location">
      <Reveal className="section-label"><span>06</span> THE SETTING</Reveal>
      <div className="location-grid">
        <Reveal><span className="eyebrow">{siteConfig.area.toUpperCase()}</span><h2>Rooted in nature.<br/><em>Made for living.</em></h2></Reveal>
        <Reveal delay={.12}>
          <p>{siteConfig.address ? siteConfig.address : 'The exact property address is being confirmed with the owner and will be shared once approved.'}</p>
          <span className="location-coord"><MapPin size={14}/> {siteConfig.area.toUpperCase()} <i/> {siteConfig.address ? 'PROPERTY ADDRESS CONFIRMED' : 'EXACT LOCATION ON REQUEST'}</span>
          {siteConfig.mapUrl && <a className="under-link location-map-link" href={siteConfig.mapUrl} target="_blank" rel="noopener noreferrer">OPEN APPROVED MAP <ArrowUpRight size={14}/></a>}
        </Reveal>
      </div>
    </section>

    <section className="contact" id="contact">
      <div className="contact-image"><img src={`${A}villa-exterior.webp`} alt="HAVEN villa exterior at dusk" loading="lazy"/></div>
      <div className="contact-shade"/>
      <div className="contact-inner">
        <Reveal>
          <span className="eyebrow light">A PRIVATE VIEWING</span>
          <h2>Some places<br/>are felt <em>instantly.</em></h2>
          <p>Begin a conversation with our residence team and discover the HAVEN experience.</p>
          <button className="btn-light" onClick={jumpToEnquiry}>REQUEST A PRIVATE VIEWING <ArrowUpRight size={15}/></button>
          <div className="contact-methods">
            {siteConfig.contact.email && <a href={'mailto:' + siteConfig.contact.email}><Mail size={15}/>{siteConfig.contact.email}</a>}
            {siteConfig.contact.phone && <a href={'tel:' + siteConfig.contact.phone}><Phone size={15}/>{siteConfig.contact.phone}</a>}
            {whatsappUrl && <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">WHATSAPP <ArrowUpRight size={14}/></a>}
            {siteConfig.contact.instagram && <a href={siteConfig.contact.instagram} target="_blank" rel="noopener noreferrer">INSTAGRAM <ArrowUpRight size={14}/></a>}
            {!siteConfig.contact.email && !siteConfig.contact.phone && !whatsappUrl && !siteConfig.contact.instagram &&
              <span>Official sales contact details will appear here after the client supplies and approves them.</span>}
          </div>
        </Reveal>
      </div>
    </section>


    <section className="privacy-section section-shell" id="privacy">
      <Reveal className="section-label"><span>07</span> PRIVACY</Reveal>
      <div className="privacy-grid">
        <div>
          <h2>Your details,<br/><em>handled with care.</em></h2>
          <p>Enquiry details are used to respond to your request. Please do not submit sensitive personal information.</p>
        </div>
        <div className="privacy-details">
          <p><strong>Website operator</strong><span>{siteConfig.privacy.controller || 'Pending owner confirmation'}</span></p>
          <p><strong>Privacy contact</strong><span>{siteConfig.privacy.contactEmail || 'Pending owner confirmation'}</span></p>
          <p><strong>Data retention</strong><span>{siteConfig.privacy.retention || 'To be confirmed before production enquiries are enabled'}</span></p>
          {siteConfig.privacy.policyUrl
            ? <a className="under-link" href={siteConfig.privacy.policyUrl} target="_blank" rel="noopener noreferrer">READ THE FULL PRIVACY POLICY <ArrowUpRight size={14}/></a>
            : <small>This summary is not the full privacy notice. An owner-approved notice must be published before production enquiries are enabled.</small>}
        </div>
      </div>
    </section>

    <footer className="footer">
      <Brand/>
      <span>DESIGNED FOR A MORE CONSIDERED WAY OF LIVING.</span>
      <div className="footer-links"><a href="#privacy">PRIVACY</a><a href="#contact">CONTACT</a><a href="#home">BACK TO TOP ↑</a></div>
      <small>© 2026 HAVEN RESIDENCE CONCEPT. ALL RIGHTS RESERVED.</small>
    </footer>

    <AnimatePresence>
      {enquiryOpen && <motion.div className="modal-backdrop enquiry-backdrop" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={()=>setEnquiryOpen(false)}>
        <motion.div className="enquiry-modal" role="dialog" aria-modal="true" aria-labelledby="enquiry-title" initial={{opacity:0,y:18}} animate={{opacity:1,y:0}} exit={{opacity:0,y:12}} onClick={e=>e.stopPropagation()}>
          <button className="modal-close" onClick={()=>setEnquiryOpen(false)} aria-label="Close enquiry form"><X/></button>
          {submitted ? <div className="form-success" role="status" aria-live="polite"><span><Check/></span><div className="eyebrow">MESSAGE RECEIVED</div><h2>Thank you.</h2><p>Your enquiry has been securely recorded.</p>{notificationSent === false && <p className="form-error">The enquiry was saved, but the team notification could not be confirmed. Please use the published contact details to follow up.</p>}<button className="btn-primary" onClick={()=>setEnquiryOpen(false)}>CLOSE <ArrowRight size={14}/></button></div> :
            <><div className="eyebrow">CONNECT WITH HAVEN</div><h2 id="enquiry-title">Request a<br/><em>private viewing.</em></h2><p className="form-intro">Share a few details so the property representative can follow up.</p>
              <form onSubmit={submitForm}>
                <label className="honeypot-field" aria-hidden="true">Leave this field empty<input name="website" value={form.website} onChange={changeForm} tabIndex="-1" autoComplete="off"/></label>
                <label>FULL NAME<input name="name" value={form.name} onChange={changeForm} placeholder="Your name" required/></label>
                <div className="form-row"><label>EMAIL ADDRESS<input type="email" name="email" value={form.email} onChange={changeForm} placeholder="you@email.com" required/></label><label>PHONE<input name="phone" value={form.phone} onChange={changeForm} placeholder="+91"/></label></div>
                <label>INTEREST<select name="interest" value={form.interest} onChange={changeForm}><option>Private viewing</option><option>Property details</option><option>Architecture and design</option><option>Other enquiry</option></select></label>
                <label>MESSAGE<textarea name="message" rows="3" value={form.message} onChange={changeForm} placeholder="Tell us a little about your enquiry"/></label>
                {submitError && <p className="form-error" role="alert">{submitError}</p>}
                {!enquiriesEnabled && <p className="form-error" role="status">Enquiries are temporarily disabled until the client-approved privacy notice and production data service are configured.</p>}
                <button className="btn-primary form-submit" type="submit" disabled={submitting || !enquiriesEnabled}>{submitting ? 'SENDING…' : 'SEND ENQUIRY'} <ArrowUpRight size={15}/></button>
                <small className="form-legal">By submitting, you ask the HAVEN operator to use these details to respond to your enquiry. See the <a href="#privacy" onClick={() => setEnquiryOpen(false)}>privacy information</a>. Do not include sensitive personal information.</small>
              </form>
            </>}
        </motion.div>
      </motion.div>}
    </AnimatePresence>
    <SceneModal scene={selected} onClose={()=>setSelected(null)} onNext={()=>stepScene(1)} onPrev={()=>stepScene(-1)}/>
    <TourVideoModal mode={tourVideo} onClose={()=>setTourVideo(null)}/>
  </main>
}

export default App