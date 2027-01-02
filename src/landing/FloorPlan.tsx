// Copyright (c) 2026 Retra. All rights reserved. Proprietary and confidential; see LICENSE.
import { useEffect, useState } from 'react'
import { tilt, useInView, useReducedMotion } from './hooks'
import { grade } from './rules'

/** A made-up school floor. `angle` is where each camera looks, in degrees (0 = right, 90 = down). */
const CAMERAS = [
  { id: 'canteen', name: 'Canteen', x: 30, y: 250, angle: 42, score: 91 },
  { id: 'corridor', name: 'Corridor', x: 30, y: 193, angle: 0, score: 88 },
  { id: 'library', name: 'Library', x: 452, y: 30, angle: 132, score: 86 },
  { id: 'stairs', name: 'Stairs', x: 281, y: 248, angle: 90, score: 89 },
  { id: 'ground', name: 'Ground', x: 610, y: 250, angle: 136, score: 93 },
  { id: 'gate', name: 'Main gate', x: 515, y: 428, angle: -90, score: 87 },
] as const

const REACH = 104
const SPREAD = 29

const point = (x: number, y: number, angle: number, distance: number) => {
  const radians = (angle * Math.PI) / 180
  return [x + Math.cos(radians) * distance, y + Math.sin(radians) * distance] as const
}

function cone(x: number, y: number, angle: number) {
  const [ax, ay] = point(x, y, angle - SPREAD, REACH)
  const [bx, by] = point(x, y, angle + SPREAD, REACH)
  return `M${x} ${y} L${ax.toFixed(1)} ${ay.toFixed(1)} A${REACH} ${REACH} 0 0 1 ${bx.toFixed(1)} ${by.toFixed(1)} Z`
}

/** Students walking about. Each follows a loop; `begin` spreads them out. */
const WALKERS = [
  { path: 'M60 178 H590 V208 H60 Z', dur: 19, begin: 0 },
  { path: 'M590 214 H60 V170 H590 Z', dur: 23, begin: -9 },
  { path: 'M120 193 H420 V214 H120 Z', dur: 15, begin: -4 },
  { path: 'M390 300 C440 270 540 290 560 340 S430 420 390 360 Z', dur: 12, begin: -2 },
  { path: 'M560 390 C500 350 420 380 430 310 S590 270 560 390 Z', dur: 16, begin: -7 },
  { path: 'M50 290 H200 V345 H50 Z', dur: 14, begin: -5 },
  { path: 'M515 450 V260 H480 V230 H515 Z', dur: 17, begin: -11 },
]

// watching -> checking -> alert, then on to the next camera while the demo is playing
const WAIT = [900, 1700, 3400]

export default function FloorPlan() {
  const reduced = useReducedMotion()
  const [ref, inView] = useInView<HTMLElement>(0.2)
  const [index, setIndex] = useState(0)
  const [phase, setPhase] = useState(0)
  const [auto, setAuto] = useState(true)
  const camera = CAMERAS[index]
  const checking = !reduced && phase === 1
  const alerting = reduced || phase === 2
  const [fx, fy] = point(camera.x, camera.y, camera.angle, 66)
  const { phoneTitle } = grade(camera.score)

  useEffect(() => {
    if (reduced || !inView || (phase === 2 && !auto)) return
    const timer = window.setTimeout(() => {
      if (phase === 2) { setIndex(i => (i + 1) % CAMERAS.length); setPhase(0) } else setPhase(phase + 1)
    }, WAIT[phase])
    return () => window.clearTimeout(timer)
  }, [phase, auto, inView, reduced, index])

  const choose = (i: number) => { setIndex(i); setPhase(1); setAuto(false) }

  // SVG motion keeps running off screen unless told to stop
  useEffect(() => {
    const svg = ref.current?.querySelector('svg')
    if (!svg) return
    if (inView) svg.unpauseAnimations(); else svg.pauseAnimations()
  }, [inView, ref])

  return (
    <figure className="rt-plan" ref={ref}>
      <div className="rt-console">
      <div className="rt-plan-stage" {...tilt}><div className="rt-plan-canvas">
        <svg viewBox="0 0 640 476" aria-hidden="true">
          <rect className="rt-floor" x="16" y="16" width="608" height="424" />
          <rect className="rt-hall" x="16" y="150" width="608" height="86" />

          {/* furniture, drawn lightly so the cameras stay readable */}
          <g className="rt-furniture">
            {[0, 1].map(room => [0, 1, 2].map(row => [0, 1, 2].map(col => (
              <rect key={`${room}-${row}-${col}`} x={40 + room * 150 + col * 38} y={66 + row * 26} width="24" height="12" rx="2" />
            ))))}
            {[0, 1, 2].map(i => <rect key={i} x={338} y={70 + i * 24} width="106" height="8" rx="2" />)}
            <rect x="500" y="72" width="94" height="44" rx="22" />
            {[[52, 312], [132, 312], [52, 372], [132, 372]].map(([x, y]) => <rect key={`${x}-${y}`} x={x} y={y} width="58" height="30" rx="6" />)}
            {Array.from({ length: 8 }, (_, i) => <line key={i} x1="240" x2="322" y1={300 + i * 15} y2={300 + i * 15} />)}
            <rect className="rt-court" x="384" y="278" width="192" height="116" />
            <line className="rt-court" x1="480" x2="480" y1="278" y2="394" />
            <circle className="rt-court" cx="480" cy="336" r="22" />
          </g>

          {CAMERAS.map((item, i) => (
            <g key={item.id} className="rt-sweep" style={{ transformOrigin: `${item.x}px ${item.y}px`, animationDelay: `${-i * 1.3}s` }}>
              <path d={cone(item.x, item.y, item.angle)} className={'rt-cone' + (i === index && alerting ? ' is-alert' : i === index && checking ? ' is-checking' : '')} />
            </g>
          ))}

          <path className="rt-walls" d="M16 16H624V440H560M470 440H16V16M166 16V150M316 16V150M466 16V150M16 150H74M122 150H216M264 150H366M414 150H516M564 150H624M16 236H96M144 236H256M304 236H446M494 236H624M226 236V440M336 236V440" />

          <g className="rt-rooms">
            <text x="30" y="40">Class 9 A</text><text x="180" y="40">Class 9 B</text>
            <text x="330" y="40">Library</text><text x="480" y="40">Staff room</text>
            <text x="292" y="199" textAnchor="middle">Corridor</text>
            <text x="30" y="424">Canteen</text><text x="240" y="424">Stairs</text><text x="350" y="424">Ground</text>
            <text x="515" y="466" textAnchor="middle">Main gate</text>
          </g>

          {!reduced && WALKERS.map((walker, i) => (
            <circle key={i} className="rt-walker" r="5.5">
              <animateMotion dur={`${walker.dur}s`} begin={`${walker.begin}s`} repeatCount="indefinite" path={walker.path} />
            </circle>
          ))}

          {(checking || alerting) && (
            <g key={camera.id} transform={`translate(${fx.toFixed(1)} ${fy.toFixed(1)})`}>
              <circle className="rt-person-a" cx="-7" cy="0" r="7" />
              <circle className="rt-person-b" cx="7" cy="1" r="7" />
              <rect className={'rt-lock' + (alerting ? ' is-alert' : '')} x="-21" y="-16" width="42" height="33" rx="5" pathLength="100" />
            </g>
          )}

          {alerting && <path key={`signal-${camera.id}`} className="rt-signal" d={`M${camera.x} ${camera.y} Q ${(camera.x + 320) / 2} ${Math.max(camera.y, 300) + 70} 320 490`} />}

          {CAMERAS.map((item, i) => {
            const hot = i === index && alerting
            return (
              <g key={item.id} className={'rt-cam' + (hot ? ' is-alert' : '')}>
                {hot && <circle className="rt-pulse" cx={item.x} cy={item.y} r="17" />}
                {i === index && checking && <circle className="rt-seek" cx={item.x} cy={item.y} r="17" />}
                <circle className="rt-cam-dot" cx={item.x} cy={item.y} r="9" />
                <circle className="rt-cam-lens" cx={item.x} cy={item.y} r="3" />
              </g>
            )
          })}
        </svg>

        {CAMERAS.map((item, i) => (
          <button key={item.id} type="button" className="rt-cam-button"
            style={{ left: `${(item.x / 640) * 100}%`, top: `${(item.y / 476) * 100}%` }}
            aria-label={`Show an alert from the ${item.name} camera`} aria-pressed={i === index}
            onClick={() => choose(i)} />
        ))}
      </div>

      </div>

      <div className="rt-rail">
        <ul aria-label="Cameras in this drawing">
          {CAMERAS.map((item, i) => {
            const state = i === index && alerting ? 'alert' : i === index && checking ? 'check' : 'ok'
            return (
              <li key={item.id}>
                <button type="button" className={'is-' + state} aria-pressed={i === index} onClick={() => choose(i)}>
                  <i aria-hidden="true" />
                  <b>{item.name}</b>
                  <span>{state === 'alert' ? `${item.score}%` : state === 'check' ? 'Checking' : 'Watching'}</span>
                </button>
              </li>
            )
          })}
        </ul>
      <div className="rt-notification-slot" aria-live={auto ? 'off' : 'polite'}>
        {!alerting && !checking && <p className="rt-quiet-note">Watching six cameras. All quiet.</p>}
        {checking && (
          <div key={camera.id} className="rt-meter">
            <span>Checking the {camera.name} camera</span>
            <i><i style={{ ['--to' as string]: camera.score / 100 }} /></i>
          </div>
        )}
        {alerting && (
          <div key={camera.id} className="rt-notification">
            <img src="/favicon.svg" alt="" width="38" height="38" />
            <div>
              <span>Retra, now</span>
              <b>{phoneTitle}</b>
              <small>{camera.name} camera, {camera.score}% sure</small>
            </div>
          </div>
        )}
      </div>

      </div>
      </div>

      <figcaption>
        <span>A drawing with made-up data. Tap any camera to test it.</span>
        {!reduced && <button type="button" className="rt-play" onClick={() => { if (!auto) setPhase(0); setAuto(!auto) }}>{auto ? 'Pause demo' : 'Play demo'}</button>}
      </figcaption>
    </figure>
  )
}
