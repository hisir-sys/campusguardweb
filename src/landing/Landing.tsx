// Copyright (c) 2026 Retra. All rights reserved. Proprietary and confidential; see LICENSE.
import { useEffect, useRef, useState } from 'react'
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css'
import '@fontsource-variable/schibsted-grotesk/wght.css'
import './landing.css'
import './motion.css'
import './premium.css'
import ContactFlow from '../ContactFlow'
import CheckStrip from './CheckStrip'
import FloorPlan from './FloorPlan'
import PrivacyFlow from './PrivacyFlow'
import Story from './Story'
import { tilt, useInView, usePageMotion, useReducedMotion } from './hooks'

const whatsapp = (message: string) => `https://wa.me/917003276998?text=${encodeURIComponent(message)}`
const MAIL = 'mailto:campusguard43@gmail.com?subject=Retra%20enquiry'

const LINKS = [
  { id: 'how', label: 'How it works' },
  { id: 'app', label: 'The app' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'faqs', label: 'Questions' },
]

const SHOTS = [
  {
    id: 'floor-map', tab: 'Where it is', phone: [1000, 634],
    alt: 'Retra floor map: a school ground floor with six cameras, the canteen camera pulsing red',
    caption: 'The floor map. The camera that raised the alert pulses, so staff know where to go.',
  },
  {
    id: 'alert', tab: 'The alert', phone: [874, 538],
    alt: 'Retra alert on the school PC: Fight detected, Canteen, 91 percent, with a Review clip button',
    caption: 'The alert on the school PC, with a sound. “Review clip” opens the saved video.',
  },
  {
    id: 'incidents', tab: 'The record', phone: [1000, 559],
    alt: 'Retra incident list with camera names, times, scores and confirm or false alarm buttons',
    caption: 'Every incident stays on record. Staff mark it confirmed or a false alarm, add a note, and can export the list.',
  },
] as const

const PLANS = [
  {
    name: 'Starter', max: 10, price: '₹2,500–8,000', for: 'For a smaller campus.',
    points: ['4 to 10 cameras', '2 team members', 'Email support', 'Installation visit', 'Incident record and review'],
  },
  {
    name: 'Professional', max: 20, price: '₹8,000–15,000', for: 'For a busy school.',
    points: ['10 to 20 cameras', '5 to 7 team members', 'Email and WhatsApp support', 'Installation visit and emergency support', 'Staff training'],
  },
  {
    name: 'Enterprise', max: 40, price: '₹15,000–30,000', for: 'For large campuses and school groups.',
    points: ['20 to 40 cameras', '10 to 15 team members', 'Email, WhatsApp and on-site support', 'Installation visit and emergency support', 'A dedicated account manager'],
  },
]

const QUESTIONS = [
  { q: 'Do we need new cameras?', a: 'Usually not. If your cameras or recorder can send a network video stream (RTSP is the common kind), Retra can read it. We check this before you commit.' },
  { q: 'What computer does it need?', a: 'A Windows PC inside the school. How many cameras one PC can watch depends on the PC, so we test it on yours before agreeing a plan.' },
  { q: 'Will it miss fights or raise false alarms?', a: 'Sometimes, yes. Treat every alert as a reason to go and look, not as proof. Retra supports your supervision and does not replace it.' },
  { q: 'What about sports and horseplay?', a: 'You can set relaxed hours for a camera, such as the ground during games. Retra still records what it sees then, but alerts nobody.' },
  { q: 'Can we try it without disturbing anyone?', a: 'Yes. In silent mode Retra records what it would have alerted and sends nothing. Run it like that for a week or two and read the list before you switch alerts on.' },
  { q: 'Does it recognise students’ faces?', a: 'No. Retra has no face recognition and does not identify anyone. It looks for what is happening, not who is there.' },
  { q: 'Who receives the alerts?', a: 'The people you choose: whoever is at the PC, phones signed in to your Retra account in the Android app, and WhatsApp numbers if you set that up.' },
  { q: 'How do we pay?', a: 'Monthly, arranged directly with us. Nothing is charged on this website.' },
]

type Props = { onLogin: () => void; onApply: () => void }

export default function Landing({ onLogin, onApply }: Props) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [shotId, setShotId] = useState<string>(SHOTS[0].id)
  const shot = SHOTS.find(item => item.id === shotId) ?? SHOTS[0]
  const page = useRef<HTMLDivElement>(null)
  usePageMotion(page)
  const reduced = useReducedMotion()
  const [showRef, showing] = useInView<HTMLDivElement>(0.4)
  const [touring, setTouring] = useState(true) // the screens change by themselves until the visitor takes over
  const [cameras, setCameras] = useState(16)
  const fits = PLANS.find(plan => cameras <= plan.max)

  useEffect(() => {
    if (!touring || !showing || reduced) return
    const timer = window.setTimeout(() => {
      setShotId(id => SHOTS[(SHOTS.findIndex(item => item.id === id) + 1) % SHOTS.length].id)
    }, 4500)
    return () => window.clearTimeout(timer)
  }, [touring, showing, reduced, shotId])

  // A link like /#pricing has to jump after React has drawn the section it points to,
  // and again once the font has loaded, because that changes the height of the text above.
  useEffect(() => {
    const id = window.location.hash.slice(1)
    if (!id) return
    const jump = () => document.getElementById(id)?.scrollIntoView({ behavior: 'instant' })
    jump()
    document.fonts.ready.then(jump)
  }, [])

  const tabKeys = (event: React.KeyboardEvent) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    event.preventDefault()
    const next = SHOTS[(SHOTS.findIndex(item => item.id === shotId) + step + SHOTS.length) % SHOTS.length]
    setShotId(next.id)
    setTouring(false)
    document.getElementById(`rt-tab-${next.id}`)?.focus()
  }

  return (
    <div className="rt" id="top" ref={page}>
      <a className="rt-skip" href="#main">Skip to content</a>
      <header className="rt-header">
        <span className="rt-read" aria-hidden="true" />
        <div className="rt-wrap rt-header-row">
          <a className="rt-logo" href="#top" aria-label="Retra home"><img src="/campusguard-logo.svg" alt="Retra" /></a>
          <button type="button" className="rt-menu" aria-expanded={menuOpen} aria-controls="rt-nav" onClick={() => setMenuOpen(open => !open)}>
            {menuOpen ? 'Close' : 'Menu'}
          </button>
          <nav id="rt-nav" className={menuOpen ? 'is-open' : ''} aria-label="Main navigation" onClick={() => setMenuOpen(false)}>
            <ul>{LINKS.map(link => <li key={link.id}><a href={`#${link.id}`}>{link.label}</a></li>)}</ul>
            <div className="rt-header-actions">
              <button type="button" className="rt-text-button" onClick={onLogin}>Log in</button>
              <a className="rt-btn rt-btn-primary rt-btn-small" href="#contact">Ask for a pilot</a>
            </div>
          </nav>
        </div>
      </header>

      <div id="main">
        <section className="rt-hero">
          <div className="rt-wrap rt-hero-grid">
            <div className="rt-hero-copy">
              <h1>
                {['Your cameras record fights.', 'Retra tells you while they happen.'].map((sentence, line) => (
                  <span key={sentence}>
                    {sentence.split(' ').map((word, i) => <em key={i} style={{ animationDelay: `${line * 0.35 + i * 0.07}s` }}>{word} </em>)}
                  </span>
                ))}
              </h1>
              <p className="rt-lede">Retra watches the CCTV your school already has, from a Windows PC inside your building, and alerts your staff when it sees a fight.</p>
              <div className="rt-actions">
                <a className="rt-btn rt-btn-primary" href="#contact">Ask for a pilot</a>
                <a className="rt-btn rt-btn-quiet" href="#app">See the app</a>
              </div>
              <p className="rt-assure">Video stays on your school’s PC. No face recognition.</p>
            </div>
            <FloorPlan />
          </div>
        </section>

        <section className="rt-band rt-band-white" id="app">
          <div className="rt-wrap">
            <div className="rt-head" data-reveal>
              <h2>The app your staff would use</h2>
              <p>These are screens from Retra for Windows, filled with made-up sample data.</p>
            </div>
            <div className="rt-tabs" role="tablist" aria-label="Screens" onKeyDown={tabKeys}>
              {SHOTS.map(item => (
                <button key={item.id} id={`rt-tab-${item.id}`} type="button" role="tab" aria-selected={item.id === shotId}
                  aria-controls="rt-shot" tabIndex={item.id === shotId ? 0 : -1} onClick={() => { setShotId(item.id); setTouring(false) }}>{item.tab}{item.id === shotId && touring && showing && !reduced && <i />}</button>
              ))}
            </div>
            <div ref={showRef} className="rt-shot-stage" {...tilt}>
            <figure className="rt-shot" id="rt-shot" role="tabpanel" aria-labelledby={`rt-tab-${shot.id}`}>
              <picture key={shot.id}>
                <source media="(max-width: 700px)" srcSet={`/app/${shot.id}-phone.webp`} width={shot.phone[0]} height={shot.phone[1]} />
                <img src={`/app/${shot.id}.webp`} alt={shot.alt} width="1800" height="1125" loading="lazy" />
              </picture>
              <figcaption>{shot.caption}</figcaption>
            </figure>
            </div>
          </div>
        </section>

        <section className="rt-band" id="how">
          <div className="rt-wrap">
            <div className="rt-head" data-reveal><h2>From camera to staff in four steps</h2></div>
            <div data-reveal><Story /></div>
          </div>
        </section>

        <section className="rt-band rt-band-white" id="rules">
          <div className="rt-wrap">
            <div className="rt-head" data-reveal>
              <h2>How sure does it have to be?</h2>
              <p>One very confident check raises an alert. A weaker one has to happen twice, so a single odd moment does not send people running.</p>
            </div>
            <div data-reveal><CheckStrip /></div>
          </div>
        </section>

        <section className="rt-band" id="privacy-facts">
          <div className="rt-wrap">
            <div className="rt-head" data-reveal>
              <h2>Your video stays in your building</h2>
              <p>The PC does the watching. The website is only a summary, and only if you switch it on.</p>
            </div>
            <PrivacyFlow />
            <div className="rt-split" data-reveal>
              <div>
                <h3>Stays on your school’s PC</h3>
                <ul>
                  <li>Live video and saved clips</li>
                  <li>Camera addresses and passwords</li>
                  <li>The full incident record and your staff’s notes</li>
                </ul>
              </div>
              <div>
                <h3>Goes to the Retra website, if you turn sync on</h3>
                <ul>
                  <li>Camera names, and how many cameras are online</li>
                  <li>For each incident: the time, camera, score, level, status and whether a clip exists</li>
                  <li>The PC’s name and app version, under your account</li>
                </ul>
              </div>
            </div>
            <p className="rt-small rt-after-split">WhatsApp and ntfy messages are off unless you set them up. If you do, a clip can be sent with an alert through that service. <a href="/privacy">Read the privacy policy</a>.</p>
          </div>
        </section>

        <section className="rt-band rt-band-white" id="pricing">
          <div className="rt-wrap">
            <div className="rt-head" data-reveal>
              <h2>Pricing</h2>
              <p>Monthly ranges. The exact price depends on your cameras and what you need, and we agree it with you before anything starts.</p>
            </div>
            <div className="rt-slider" data-reveal>
              <label htmlFor="rt-cameras">How many cameras? <output>{cameras > 40 ? 'More than 40' : cameras}</output></label>
              <input id="rt-cameras" type="range" min="4" max="44" value={cameras} onChange={event => setCameras(Number(event.target.value))}
                style={{ ['--at' as string]: `${((cameras - 4) / 40) * 100}%` }} />
              <p aria-live="polite">{fits ? <>That is the <b>{fits.name}</b> range.</> : <>Bigger than our listed plans. <a href={whatsapp('Hello Retra, we have more than 40 cameras.')} target="_blank" rel="noopener noreferrer">Ask us for a price</a>.</>}</p>
            </div>
            <div className="rt-plans" data-reveal>
              {PLANS.map(plan => (
                <article key={plan.name} className={fits?.name === plan.name ? 'is-fit' : ''}>
                  <h3>{plan.name}</h3>
                  <p className="rt-plan-for">{plan.for}</p>
                  <p className="rt-price"><b>{plan.price}</b> a month</p>
                  <ul>{plan.points.map(item => <li key={item}>{item}</li>)}</ul>
                  <a className="rt-btn rt-btn-quiet" href={whatsapp(`Hello Retra, please share details about the ${plan.name} plan.`)} target="_blank" rel="noopener noreferrer">Ask about {plan.name}</a>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="rt-band" id="faqs">
          <div className="rt-wrap rt-faq">
            <div className="rt-head" data-reveal><h2>Questions schools ask</h2></div>
            <div>
              {QUESTIONS.map(item => (
                <details key={item.q}>
                  <summary>{item.q}</summary>
                  <p>{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="rt-band rt-band-white" id="contact">
          <div className="rt-wrap rt-contact">
            <div data-reveal>
              <h2>Ask for a pilot</h2>
              <p>Tell us about your school and a person will reply, usually within a day. We check your cameras, set Retra up on a PC in your school, and can start it in silent mode so you see how it behaves first.</p>
              <ul className="rt-direct">
                <li><a href={whatsapp('Hello Retra, I would like to know about a pilot at our school.')} target="_blank" rel="noopener noreferrer">Message us on WhatsApp</a></li>
                <li><a href={MAIL}>Email campusguard43@gmail.com</a></li>
                <li><button type="button" className="rt-link-button" onClick={onApply}>Apply for an account to try the app</button></li>
              </ul>
            </div>
            <div className="contact-card"><ContactFlow /></div>
          </div>
        </section>
      </div>

      <footer className="rt-footer">
        <div className="rt-wrap">
          <div className="rt-footer-top">
            <a className="rt-logo" href="#top" aria-label="Retra home"><img src="/campusguard-logo-white.svg" alt="Retra" /></a>
            <p>Retra helps your staff notice a fight sooner. It does not replace supervision.</p>
          </div>
          <ul>
            {LINKS.map(link => <li key={link.id}><a href={`#${link.id}`}>{link.label}</a></li>)}
            <li><button type="button" className="rt-link-button" onClick={onLogin}>Log in</button></li>
            <li><button type="button" className="rt-link-button" onClick={onApply}>Apply for access</button></li>
            <li><a href="/privacy">Privacy policy</a></li>
          </ul>
          <p className="rt-copyright">© {new Date().getFullYear()} Retra. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
