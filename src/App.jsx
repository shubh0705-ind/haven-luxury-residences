import React, { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, BedDouble, Check, ChevronDown,
  ChevronLeft, ChevronRight, Expand, Home, Instagram, Mail, MapPin, Menu, Moon,
  MoveUpRight, Play, Plus, Ruler, Sun, Waves, X
} from 'lucide-react'

const A = '/images/'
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
  return <a className="brand" href="#home" aria-label="HAVEN home">
    <span className="brand-symbol"><span/><span/><span/></span>
    <span className="brand-type">HAVEN<small>PRIVATE RESIDENCE · GOA</small></span>
  </a>
}

function Header({ onEnquire }) {
  const [menu, setMenu] = useState(false)
  const links = [['The villa', '#villa'], ['Interiors', '#interiors'], ['Experiences', '#experiences'], ['Gallery', '#gallery'], ['Location', '#location']]
  return <header className="header">
    <Brand/>
    <nav className={`nav ${menu ? 'nav-open' : ''}`}>
      {links.map(([label, href]) => <a key={href} href={href} onClick={() => setMenu(false)}>{label}</a>)}
      <button className="nav-mobile-enquire" onClick={() => {setMenu(false); onEnquire()}}>Enquire <ArrowUpRight size={15}/></button>
    </nav>
    <button className="header-enquire" onClick={onEnquire}>ENQUIRE NOW <ArrowUpRight size={14}/></button>
    <button className="menu-toggle" onClick={() => setMenu(!menu)} aria-label="Toggle navigation">{menu ? <X/> : <Menu/>}</button>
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
    <img src={src} alt={alt} loading={priority ? 'eager' : 'lazy'} fetchPriority={priority ? 'high' : 'auto'}/>
    <span className="photo-grain"/>
  </Element>
}

function SceneModal({ scene, onClose, onNext, onPrev }) {
  if (!scene) return null
  const index = scenes.findIndex(s => s.id === scene.id)
  return <AnimatePresence>
    <motion.div className="modal-backdrop" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={onClose}>
      <motion.div className="scene-modal" role="dialog" aria-modal="true" aria-label={`${scene.label} gallery view`} initial={{opacity:0, scale:.97, y:18}} animate={{opacity:1,scale:1,y:0}} exit={{opacity:0,scale:.98,y:10}} onClick={e=>e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close gallery"><X/></button>
        <div className="modal-image"><img src={scene.image} alt={scene.label}/><div className="modal-image-shade"/></div>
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
  const videoRef = useRef(null)
  const isOrbit = mode === 'orbit'
  const source = isOrbit ? '/videos/haven-360-orbit-wide.mp4' : '/videos/haven-property-film.mp4'
  const title = isOrbit ? 'The exterior, in motion.' : 'The HAVEN property film.'
  const sub = isOrbit
    ? 'A generated multi-view camera orbit around the villa exterior.'
    : 'A cinematic sequence through the exterior, living room, kitchen, master suite and pool garden.'
  return <AnimatePresence>
    {mode && <motion.div className="modal-backdrop tour-backdrop" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={onClose}>
      <motion.div className="tour-modal" role="dialog" aria-modal="true" aria-label={title} initial={{opacity:0, y:18, scale:.985}} animate={{opacity:1,y:0,scale:1}} exit={{opacity:0,y:12,scale:.985}} onClick={e=>e.stopPropagation()}>
        <div className="tour-modal-top">
          <div><span className="eyebrow">HAVEN / IMMERSIVE VISUALIZATION</span><h2>{title}</h2><p>{sub}</p></div>
          <button className="modal-close" onClick={onClose} aria-label="Close video tour"><X/></button>
        </div>
        <video ref={videoRef} key={source} className="tour-player" src={source} poster="/images/villa-exterior.webp" controls autoPlay muted playsInline loop={isOrbit} preload="metadata" />
        <div className="tour-modal-bottom"><span><i/> {isOrbit ? '360° ORBIT PREVIEW' : 'FULL PROPERTY FILM'}</span><span>AI-GENERATED ARCHITECTURAL CONCEPT VISUALS</span></div>
      </motion.div>
    </motion.div>}
  </AnimatePresence>
}

function App() {
  const [night, setNight] = useState(false)
  const [selected, setSelected] = useState(null)
  const [tourVideo, setTourVideo] = useState(null)
  const [enquiryOpen, setEnquiryOpen] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [form, setForm] = useState({name:'', email:'', phone:'', interest:'Private viewing', message:'', website:''})
  const [pointer, setPointer] = useState({x:0,y:0})
  const heroRef = useRef(null)
  const reduce = useReducedMotion()

  const openScene = scene => setSelected(scene)
  const stepScene = direction => {
    if (!selected) return
    const idx = scenes.findIndex(s => s.id === selected.id)
    setSelected(scenes[(idx + direction + scenes.length) % scenes.length])
  }
  const handlePointer = e => {
    if (reduce || !heroRef.current || window.matchMedia('(pointer: coarse)').matches) return
    const r = heroRef.current.getBoundingClientRect()
    setPointer({x: (e.clientX - r.left) / r.width - .5, y: (e.clientY - r.top) / r.height - .5})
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
  }

  useEffect(() => {
    if (!selected && !tourVideo && !enquiryOpen) return
    const closeOnEscape = event => {
      if (event.key === 'Escape') {
        setSelected(null)
        setTourVideo(null)
        setEnquiryOpen(false)
      }
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [selected, tourVideo, enquiryOpen])

  return <main className={night ? 'site night-mode' : 'site'}>
    <Header onEnquire={jumpToEnquiry}/>

    <section className="hero" id="home" ref={heroRef} onPointerMove={handlePointer} onPointerLeave={()=>setPointer({x:0,y:0})}>
      <motion.div className="hero-image-wrap" animate={reduce ? {} : {
        x: pointer.x * -13, y: pointer.y * -9, scale: 1.045,
        rotateY: pointer.x * -1.2, rotateX: pointer.y * .8
      }} transition={{type:'spring', stiffness:45, damping:20}}>
        <img className="hero-image" src={`${A}villa-exterior.webp`} alt="HAVEN contemporary villa with pool, tropical garden and covered parking" fetchPriority="high"/>
      </motion.div>
      <div className="hero-vignette"/>
      <div className="hero-topline"><span>EXCLUSIVE PRIVATE RESIDENCE</span><span>15°29' N &nbsp; 73°49' E</span></div>
      <div className="hero-copy">
        <motion.div className="hero-kicker" initial={{opacity:0, y:16}} animate={{opacity:1,y:0}} transition={{delay:.2}}>A PRIVATE SANCTUARY <span/></motion.div>
        <motion.h1 initial={{opacity:0, y:24}} animate={{opacity:1,y:0}} transition={{delay:.32,duration:.9}}>A quieter kind<br/>of <em>extraordinary.</em></motion.h1>
        <motion.p initial={{opacity:0,y:18}} animate={{opacity:1,y:0}} transition={{delay:.48}}>Contemporary architecture, natural textures and open-air living — composed around the calm of Goa.</motion.p>
        <motion.div className="hero-actions" initial={{opacity:0,y:15}} animate={{opacity:1,y:0}} transition={{delay:.62}}>
          <a className="btn-primary" href="#villa">DISCOVER THE VILLA <ArrowUpRight size={15}/></a>
          <button className="btn-play" onClick={()=>setTourVideo('orbit')}><span><Play size={12} fill="currentColor"/></span> WATCH 360° ORBIT</button>
        </motion.div>
      </div>
      <div className="hero-aside"><div className="aside-line"/><span>ARCHITECTURE IN HARMONY WITH NATURE</span></div>
      <div className="hero-tools">
        <button onClick={()=>setNight(false)} className={!night?'active':''} aria-label="Day color treatment"><Sun size={16}/></button>
        <button onClick={()=>setNight(true)} className={night?'active':''} aria-label="Evening color treatment"><Moon size={16}/></button>
        <button onClick={()=>openScene(scenes[0])} aria-label="Open immersive scene"><Expand size={15}/></button>
      </div>
      <div className="hero-bottom">
        <div className="hero-index"><b>01</b><span/><small>05</small></div>
        <div className="hero-scroll">SCROLL TO DISCOVER <ArrowDown size={14}/></div>
        <div className="hero-location"><MapPin size={13}/> GOA, INDIA</div>
      </div>
    </section>

    <section className="intro section-shell" id="villa">
      <Reveal className="section-label"><span>01</span> THE RESIDENCE</Reveal>
      <div className="intro-grid">
        <Reveal><h2>Architecture that<br/>lets life <em>unfold.</em></h2></Reveal>
        <Reveal delay={.12} className="intro-text"><p>HAVEN is imagined as a private retreat where clean architectural lines meet the softness of the landscape. Expansive glazing draws the garden inward; natural stone and warm timber bring a sense of permanence and calm.</p><div className="intro-actions"><a className="under-link" href="#interiors">EXPLORE THE SPACES <ArrowUpRight size={14}/></a><button className="under-link under-button" onClick={()=>setTourVideo('film')}>WATCH PROPERTY FILM <Play size={12}/></button></div></Reveal>
      </div>
      <Reveal className="spec-strip" delay={.08}>
        <div><BedDouble/><strong>04</strong><span>BEDROOMS</span></div>
        <div><Waves/><strong>01</strong><span>PRIVATE POOL</span></div>
        <div><Ruler/><strong>5,200</strong><span>BUILT-UP SQ. FT.</span></div>
        <div><Home/><strong>02</strong><span>LEVELS</span></div>
      </Reveal>
    </section>

    <section className="residence-image-section">
      <PhotoFrame src={`${A}villa-exterior.webp`} alt="Golden hour view of the HAVEN villa" className="wide-photo"/>
      <div className="wide-caption"><span>THE EXTERIOR</span><span>01 / 05</span></div>
    </section>

    <section className="interiors section-shell" id="interiors">
      <Reveal className="section-label"><span>02</span> THE INTERIORS</Reveal>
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
        {scenes.slice(2).map((s,i)=><Reveal key={s.id} className="room-card" delay={i*.08}>
          <button className="room-photo" onClick={()=>openScene(s)}><img src={s.image} alt={s.label} loading="lazy"/><span><Plus size={17}/></span></button>
          <div className="room-caption"><span>0{i+2} — {s.category}</span><h3>{s.label}</h3></div>
        </Reveal>)}
      </div>
    </section>

    <section className="experience" id="experiences">
      <PhotoFrame src={`${A}pool-garden.webp`} alt="Tropical pool and garden at the villa" className="experience-photo"/>
      <div className="experience-overlay"/>
      <div className="experience-copy">
        <Reveal><span className="eyebrow light">03 — OUTDOOR LIVING</span><h2>Stay close<br/>to <em>the outdoors.</em></h2><p>From slow mornings by the pool to long evenings beneath the palms, the landscape is an extension of the home — never an afterthought.</p><div className="experience-actions"><button className="btn-light" onClick={()=>openScene(scenes[4])}>EXPLORE THE GARDEN <ArrowUpRight size={15}/></button><button className="experience-film-link" onClick={()=>setTourVideo('film')}><Play size={13}/> PLAY THE PROPERTY FILM</button></div></Reveal>
      </div>
      <div className="experience-mark">LANDSCAPE / LIGHT / STILLNESS</div>
    </section>

    <section className="gallery section-shell" id="gallery">
      <Reveal className="section-label"><span>04</span> THE GALLERY</Reveal>
      <div className="gallery-header"><Reveal><h2>A closer look<br/>at <em>HAVEN.</em></h2></Reveal><Reveal delay={.1}><p>Explore the residence through a curated collection of spaces and details.</p></Reveal></div>
      <div className="gallery-grid">
        <button className="gallery-tile gallery-large" onClick={()=>openScene(scenes[0])} aria-label="Open exterior image"><img src={scenes[0].image} alt="HAVEN villa exterior"/><span>01 / EXTERIOR <ArrowUpRight/></span></button>
        <button className="gallery-tile" onClick={()=>openScene(scenes[1])} aria-label="Open living room image"><img src={scenes[1].image} alt="HAVEN living room"/><span>02 / LIVING <ArrowUpRight/></span></button>
        <button className="gallery-tile" onClick={()=>openScene(scenes[2])} aria-label="Open kitchen image"><img src={scenes[2].image} alt="HAVEN kitchen and dining"/><span>03 / KITCHEN <ArrowUpRight/></span></button>
        <button className="gallery-tile" onClick={()=>openScene(scenes[3])} aria-label="Open master suite image"><img src={scenes[3].image} alt="HAVEN master suite"/><span>04 / MASTER SUITE <ArrowUpRight/></span></button>
        <button className="gallery-tile" onClick={()=>openScene(scenes[4])} aria-label="Open pool and garden image"><img src={scenes[4].image} alt="HAVEN pool and tropical garden"/><span>05 / POOL & GARDEN <ArrowUpRight/></span></button>
      </div>
    </section>

    <section className="location-section section-shell" id="location">
      <Reveal className="section-label"><span>05</span> THE SETTING</Reveal>
      <div className="location-grid">
        <Reveal><span className="eyebrow">GOA, INDIA</span><h2>Rooted in nature.<br/><em>Made for living.</em></h2></Reveal>
        <Reveal delay={.12}><p>Set within a lush tropical environment, HAVEN is envisioned as a calm escape with a strong connection to its surroundings. The location details and travel information can be tailored to the final property.</p><span className="location-coord"><MapPin size={14}/> GOA, INDIA <i/> 15°29' N · 73°49' E</span></Reveal>
      </div>
    </section>

    <section className="contact" id="contact">
      <div className="contact-image"><img src={`${A}villa-exterior.webp`} alt="HAVEN villa exterior at dusk" loading="lazy"/></div>
      <div className="contact-shade"/>
      <div className="contact-inner">
        <Reveal><span className="eyebrow light">A PRIVATE VIEWING</span><h2>Some places<br/>are felt <em>instantly.</em></h2><p>Begin a conversation with our residence team and discover the HAVEN experience.</p><button className="btn-light" onClick={jumpToEnquiry}>REQUEST A PRIVATE VIEWING <ArrowUpRight size={15}/></button></Reveal>
      </div>
    </section>

    <footer className="footer">
      <Brand/>
      <span>DESIGNED FOR A MORE CONSIDERED WAY OF LIVING.</span>
      <a href="#home">BACK TO TOP ↑</a>
      <small>© 2026 HAVEN RESIDENCE CONCEPT. ALL RIGHTS RESERVED.</small>
    </footer>

    <AnimatePresence>
      {enquiryOpen && <motion.div className="modal-backdrop enquiry-backdrop" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={()=>setEnquiryOpen(false)}>
        <motion.div className="enquiry-modal" role="dialog" aria-modal="true" aria-labelledby="enquiry-title" initial={{opacity:0,y:18}} animate={{opacity:1,y:0}} exit={{opacity:0,y:12}} onClick={e=>e.stopPropagation()}>
          <button className="modal-close" onClick={()=>setEnquiryOpen(false)}><X/></button>
          {submitted ? <div className="form-success" role="status" aria-live="polite"><span><Check/></span><div className="eyebrow">MESSAGE RECEIVED</div><h2>Thank you.</h2><p>Your enquiry has been received. The HAVEN team can now follow up using its private enquiry records.</p><button className="btn-primary" onClick={()=>setEnquiryOpen(false)}>CLOSE <ArrowRight size={14}/></button></div> :
            <><div className="eyebrow">CONNECT WITH HAVEN</div><h2 id="enquiry-title">Request a<br/><em>private viewing.</em></h2><p className="form-intro">Share a few details and our residence team will be in touch.</p>
              <form onSubmit={submitForm}>
                <label className="honeypot-field" aria-hidden="true">Leave this field empty<input name="website" value={form.website} onChange={changeForm} tabIndex="-1" autoComplete="off"/></label>
                <label>FULL NAME<input name="name" value={form.name} onChange={changeForm} placeholder="Your name" required/></label>
                <div className="form-row"><label>EMAIL ADDRESS<input type="email" name="email" value={form.email} onChange={changeForm} placeholder="you@email.com" required/></label><label>PHONE<input name="phone" value={form.phone} onChange={changeForm} placeholder="+91"/></label></div>
                <label>INTEREST<select name="interest" value={form.interest} onChange={changeForm}><option>Private viewing</option><option>Property details</option><option>Architecture and design</option><option>Other enquiry</option></select></label>
                <label>MESSAGE<textarea name="message" rows="3" value={form.message} onChange={changeForm} placeholder="Tell us a little about your enquiry"/></label>
                {submitError && <p className="form-error" role="alert">{submitError}</p>}
                <button className="btn-primary form-submit" type="submit" disabled={submitting}>{submitting ? 'SENDING…' : 'SEND ENQUIRY'} <ArrowUpRight size={15}/></button>
                <small className="form-legal">Your enquiry is stored securely for the HAVEN team to follow up.</small>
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