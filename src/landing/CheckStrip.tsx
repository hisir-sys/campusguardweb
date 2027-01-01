// Copyright (c) 2026 Retra. All rights reserved. Proprietary and confidential; see LICENSE.
import { useState } from 'react'
import { ALONE, COUNTS_FROM, RUSH_ALONE, RUSH_AVERAGE, WINDOW_SECONDS, grade, judge, type Verdict } from './rules'

const SECONDS_APART = 3
const SCENES = [
  { id: 'fight', label: 'A clear fight', scores: [9, 91, 94, 88], rush: false },
  { id: 'scuffle', label: 'A scuffle that carries on', scores: [14, 68, 47, 76], rush: false },
  { id: 'shove', label: 'One shove, then nothing', scores: [8, 71, 23, 11], rush: false },
  { id: 'bell', label: 'Everyone rushing at the bell', scores: [18, 73, 70, 69], rush: true },
] as const

function explain(verdict: Verdict, rush: boolean): { title: string; detail: string } {
  if (verdict.alert) {
    const { phoneTitle } = grade(verdict.score)
    const why = verdict.alone
      ? `One check of ${rush ? RUSH_ALONE : ALONE}% or more is enough on its own.`
      : `${verdict.checks === 2 ? 'Two' : 'Three'} checks of ${COUNTS_FROM}% or more within ${WINDOW_SECONDS} seconds, averaging ${Math.round(verdict.score)}%.`
    return { title: `Alert on check ${verdict.at + 1}`, detail: `${why} Staff phones show “${phoneTitle}”.` }
  }
  const detail = verdict.counted === 0
    ? `Nothing reached ${COUNTS_FROM}%.`
    : rush
      ? `While most people in view are rushing, Retra needs one check of ${RUSH_ALONE}%, or three that average ${RUSH_AVERAGE}%.`
      : `Only one check reached ${COUNTS_FROM}%, and it stayed under ${ALONE}%.`
  return { title: 'No alert', detail }
}

export default function CheckStrip() {
  const [sceneId, setSceneId] = useState<string>('scuffle')
  const scene = SCENES.find(item => item.id === sceneId) ?? SCENES[0]
  const [rush, setRush] = useState<boolean>(scene.rush)
  const verdict = judge(scene.scores, SECONDS_APART, rush)
  const { title, detail } = explain(verdict, rush)
  const aloneLine = rush ? RUSH_ALONE : ALONE

  return (
    <div className="rt-rules">
      <div className="rt-chart-card">
        <div className="rt-chart" role="img"
          aria-label={`Example checks of one camera: ${scene.scores.map((score, i) => `${score}% at ${i * SECONDS_APART} seconds`).join(', ')}`}>
          <div className="rt-line rt-line-alone" style={{ bottom: `${aloneLine}%` }}><span>{aloneLine}% is enough alone</span></div>
          <div className="rt-line rt-line-counts" style={{ bottom: `${COUNTS_FROM}%` }}><span>{COUNTS_FROM}% counts</span></div>
          {scene.scores.map((score, index) => {
            const tone = verdict.alert && index === verdict.at ? ' is-alert' : score >= COUNTS_FROM ? ' is-counted' : ''
            return (
              <div className="rt-bar-slot" key={index}>
                <div className={'rt-bar' + tone} style={{ height: `${score}%` }}><b>{score}%</b></div>
              </div>
            )
          })}
        </div>
        <div className="rt-times" aria-hidden="true">{scene.scores.map((_, index) => <span key={index}>{index * SECONDS_APART} s</span>)}</div>
        <p className="rt-chart-note">Each bar is one check of one camera: how sure Retra is that it sees a fight. The numbers are examples; the rule is the app’s own.</p>
      </div>

      <div className="rt-controls">
        <div className="rt-scenes" role="group" aria-label="Pick a moment">
          {SCENES.map(item => (
            <button key={item.id} type="button" aria-pressed={item.id === sceneId}
              onClick={() => { setSceneId(item.id); setRush(item.rush) }}>{item.label}</button>
          ))}
        </div>
        <label className="rt-switch">
          <input type="checkbox" role="switch" checked={rush} onChange={event => setRush(event.target.checked)} />
          <span aria-hidden="true" />
          Most people in view are rushing
        </label>
        <div className={'rt-verdict' + (verdict.alert ? ' is-alert' : '')} aria-live="polite">
          <b>{title}</b>
          <p>{detail}</p>
        </div>
        <p className="rt-small">Retra notices crowd rushes by itself. A school can raise or lower the {COUNTS_FROM}% line.</p>
      </div>
    </div>
  )
}
