// Copyright (c) 2027 Retra. All rights reserved. Proprietary and confidential; see LICENSE.
import { useEffect, useState } from 'react'
import { useInView, useReducedMotion } from './hooks'

const STEPS = [
  { title: 'Your cameras feed one PC', text: 'Retra reads the CCTV you already have over the school network: cameras and recorders with an RTSP, HTTP or MJPEG stream, and USB cameras.', label: 'Six camera pictures feeding one PC in the school' },
  { title: 'It checks every camera', text: 'Again and again it looks at a few seconds of video from each one. It only counts a fight when at least two people are in view.', label: 'Two people in a camera picture being checked, with a confidence figure rising' },
  { title: 'It raises the alarm', text: 'The PC sounds an alarm and shows which camera and how sure it is. Staff phones can get the same alert.', label: 'The alert on the school PC and on a staff phone' },
  { title: 'Your staff decide', text: 'Someone goes to look. Afterwards you open the saved clip and mark the incident confirmed or a false alarm.', label: 'Reviewing the saved clip' },
]
const SECONDS = 6
const SURE = 91

/** A person as a camera sees them: a soft silhouette, not a face. */
function Figure({ className = '', x, h = 62 }: { className?: string; x: number; h?: number }) {
  return (
    <span className={'rt-fig ' + className} style={{ left: `${x}%`, height: `${h}%` }}>
      <svg viewBox="0 0 40 92" aria-hidden="true">
        <circle cx="20" cy="12" r="10" />
        <path d="M9 30 Q20 22 31 30 L28 56 H12 Z" />
        <path className="rt-limb" d="M12 32 L6 54 M28 32 L35 50 M16 56 L12 86 M24 56 L30 86" />
      </svg>
    </span>
  )
}

function Feed({ name, className = '', children }: { name: string; className?: string; children?: React.ReactNode }) {
  return (
    <div className={'rt-feedbox ' + className}>
      {children}
      <span className="rt-feedname">{name}</span>
      <i className="rt-rec" />
    </div>
  )
}

function CountUp({ to, still }: { to: number; still: boolean }) {
  const [value, setValue] = useState(still ? to : 8)
  useEffect(() => {
    if (still) { setValue(to); return }
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 2400)
      setValue(Math.round(8 + (to - 8) * (1 - (1 - t) ** 3)))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [to, still])
  return <>{value}%</>
}

function Cameras() {
  return (
    <div className="rt-scene-cams">
      <div className="rt-wall">
        {['Canteen', 'Corridor', 'Library', 'Stairs', 'Ground', 'Main gate'].map((name, i) => (
          <Feed key={name} name={name} className="rt-pop">
            <Figure x={16 + (i * 13) % 40} className="rt-stroll" h={54} />
            {i % 2 === 0 && <Figure x={62} className="rt-stroll is-back" h={44} />}
          </Feed>
        ))}
      </div>
      <div className="rt-wire-down"><i /><i /><i /></div>
      <div className="rt-pcbar"><b>One PC in your school</b><span>Reading 6 cameras</span></div>
    </div>
  )
}

function Check({ still }: { still: boolean }) {
  return (
    <div className="rt-scene-check">
      <Feed name="Canteen" className="is-large">
        <Figure x={33} className="rt-shove-a" />
        <Figure x={50} className="rt-shove-b" />
        <span className="rt-box"><em>2 people</em></span>
        <span className="rt-scanline" />
      </Feed>
      <div className="rt-sure">
        <span>How sure</span>
        <b><CountUp to={SURE} still={still} /></b>
        <i><i /></i>
      </div>
    </div>
  )
}

function Alarm() {
  return (
    <div className="rt-scene-alarm">
      <div className="rt-window">
        <div className="rt-window-bar"><img src="/favicon.svg" alt="" width="18" height="18" />Retra on the school PC</div>
        <div className="rt-window-body">
          <b>Fight detected</b>
          <span>Canteen camera, {SURE}% sure</span>
          <Feed name="Canteen"><Figure x={34} className="rt-shove-a" /><Figure x={50} className="rt-shove-b" /></Feed>
          <span className="rt-fake-button">Review clip</span>
        </div>
      </div>
      <div className="rt-handset">
        <i className="rt-notch" />
        <div className="rt-push">
          <img src="/favicon.svg" alt="" width="22" height="22" />
          <p><b>Fight detected</b>Canteen camera, {SURE}% sure</p>
        </div>
      </div>
    </div>
  )
}

function Decide({ onPick }: { onPick: () => void }) {
  const [verdict, setVerdict] = useState('')
  const pick = (value: string) => { setVerdict(value); onPick() }
  return (
    <div className="rt-scene-decide">
      <Feed name="Saved clip, Canteen" className="is-large">
        <Figure x={33} className="rt-shove-a" />
        <Figure x={50} className="rt-shove-b" />
        <span className="rt-scrub"><i /></span>
      </Feed>
      <div className="rt-verdict-row">
        <button type="button" aria-pressed={verdict === 'yes'} onClick={() => pick('yes')}>Confirmed</button>
        <button type="button" aria-pressed={verdict === 'no'} onClick={() => pick('no')}>False alarm</button>
      </div>
      <p aria-live="polite">{verdict === 'yes' ? 'Marked confirmed and kept on record.' : verdict === 'no' ? 'Marked as a false alarm and kept on record.' : 'Try it: what would you mark this one?'}</p>
    </div>
  )
}

export default function Story() {
  const reduced = useReducedMotion()
  const [ref, inView] = useInView<HTMLDivElement>(0.4)
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(true)
  const running = playing && inView && !reduced

  useEffect(() => {
    if (!running) return
    const timer = window.setTimeout(() => setStep(s => (s + 1) % STEPS.length), SECONDS * 1000)
    return () => window.clearTimeout(timer)
  }, [running, step])

  return (
    <div className={'rt-story' + (running ? ' is-running' : '')} ref={ref}>
      <ol className="rt-story-steps">
        {STEPS.map((item, i) => (
          <li key={item.title} className={i === step ? 'is-on' : ''}>
            <button type="button" aria-current={i === step ? 'step' : undefined} onClick={() => { setStep(i); setPlaying(false) }}>
              <b>{i + 1}</b><span>{item.title}</span>
            </button>
            {i === step && <p>{item.text}</p>}
            {i === step && !reduced && <i className="rt-progress" key={`${step}-${running}`} style={{ animationDuration: `${SECONDS}s` }} />}
          </li>
        ))}
      </ol>
      <div className="rt-stage">
        <div className="rt-scene" key={step} role="group" aria-label={STEPS[step].label}>
          {step === 0 && <Cameras />}
          {step === 1 && <Check still={reduced} />}
          {step === 2 && <Alarm />}
          {step === 3 && <Decide onPick={() => setPlaying(false)} />}
        </div>
        {!reduced && <button type="button" className="rt-play is-dark" onClick={() => setPlaying(!playing)}>{playing ? 'Pause' : 'Play'}</button>}
      </div>
    </div>
  )
}
