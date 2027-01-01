// Copyright (c) 2026 Retra. All rights reserved. Proprietary and confidential; see LICENSE.
import { useEffect, useState } from 'react'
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

export default function FloorPlan() {
  const [selected, setSelected] = useState<string>('canteen')
  // The drawing is calm for a moment after loading, then the canteen raises its alert once.
  const [alerting, setAlerting] = useState(false)
  const [tapped, setTapped] = useState(false) // screen readers hear changes the visitor makes, not the intro
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setAlerting(true); return }
    const timer = window.setTimeout(() => setAlerting(true), 1100)
    return () => window.clearTimeout(timer)
  }, [])
  const camera = CAMERAS.find(item => item.id === selected) ?? CAMERAS[0]
  const [fx, fy] = point(camera.x, camera.y, camera.angle, 66)
  const { phoneTitle } = grade(camera.score)

  return (
    <figure className="rt-plan">
      <div className="rt-plan-stage"><div className="rt-plan-canvas">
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

          {CAMERAS.map(item => (
            <path key={item.id} d={cone(item.x, item.y, item.angle)}
              className={'rt-cone' + (alerting && item.id === selected ? ' is-alert' : '')} />
          ))}

          <path className="rt-walls" d="M16 16H624V440H560M470 440H16V16M166 16V150M316 16V150M466 16V150M16 150H74M122 150H216M264 150H366M414 150H516M564 150H624M16 236H96M144 236H256M304 236H446M494 236H624M226 236V440M336 236V440" />

          <g className="rt-rooms">
            <text x="30" y="40">Class 9 A</text><text x="180" y="40">Class 9 B</text>
            <text x="330" y="40">Library</text><text x="480" y="40">Staff room</text>
            <text x="292" y="199" textAnchor="middle">Corridor</text>
            <text x="30" y="424">Canteen</text><text x="240" y="424">Stairs</text><text x="350" y="424">Ground</text>
            <text x="515" y="466" textAnchor="middle">Main gate</text>
          </g>

          {alerting && (
            <g key={selected} className="rt-scuffle" transform={`translate(${fx.toFixed(1)} ${fy.toFixed(1)})`}>
              <circle className="rt-person-a" cx="-7" cy="0" r="7" />
              <circle className="rt-person-b" cx="7" cy="1" r="7" />
            </g>
          )}

          {CAMERAS.map(item => {
            const hot = alerting && item.id === selected
            return (
              <g key={item.id} className={'rt-cam' + (hot ? ' is-alert' : '')}>
                {hot && <circle className="rt-pulse" cx={item.x} cy={item.y} r="17" />}
                <circle className="rt-cam-dot" cx={item.x} cy={item.y} r="9" />
                <circle className="rt-cam-lens" cx={item.x} cy={item.y} r="3" />
              </g>
            )
          })}
        </svg>

        {CAMERAS.map(item => (
          <button key={item.id} type="button" className="rt-cam-button"
            style={{ left: `${(item.x / 640) * 100}%`, top: `${(item.y / 476) * 100}%` }}
            aria-label={`Show an alert from the ${item.name} camera`} aria-pressed={item.id === selected}
            onClick={() => { setSelected(item.id); setAlerting(true); setTapped(true) }} />
        ))}
      </div>

      <div className="rt-notification-slot" aria-live={tapped ? 'polite' : 'off'}>
        {!alerting && <p className="rt-quiet-note">All quiet on six cameras.</p>}
        {alerting && (
          <div key={selected} className="rt-notification">
            <img src="/favicon.svg" alt="" width="38" height="38" />
            <div>
              <span>Retra, now</span>
              <b>{phoneTitle}</b>
              <small>{camera.name} camera, {camera.score}% sure</small>
            </div>
          </div>
        )}
      </div></div>

      <figcaption>A drawing with made-up data. Tap any camera to see the alert it would send.</figcaption>
    </figure>
  )
}
