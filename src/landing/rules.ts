// Copyright (c) 2026 Retra. All rights reserved. Proprietary and confidential; see LICENSE.
/**
 * The desktop app's alert rule (FightDecision in campusguard/ai_pipeline.py), so the website
 * shows what the product really does. Change these together with the app.
 */
export const COUNTS_FROM = 65   // default school setting: a check at this score or more counts
export const ALONE = 80         // one check this high is enough on its own
export const RUSH_ALONE = 92    // ... while most people in view are rushing
export const RUSH_CHECKS = 3
export const RUSH_AVERAGE = 80
export const WINDOW_SECONDS = 9

export type Verdict =
  | { alert: true; at: number; score: number; checks: number; alone: boolean }
  | { alert: false; counted: number }

export function judge(scores: readonly number[], secondsApart: number, rush: boolean): Verdict {
  const hits: Array<{ time: number; score: number }> = []
  let counted = 0
  for (let index = 0; index < scores.length; index++) {
    const time = index * secondsApart
    const score = scores[index]
    while (hits.length && time - hits[0].time > WINDOW_SECONDS) hits.shift()
    if (score < COUNTS_FROM) continue
    hits.push({ time, score })
    counted++
    const alone = score >= (rush ? RUSH_ALONE : ALONE)
    if (!alone && hits.length < (rush ? RUSH_CHECKS : 2)) continue
    const graded = alone ? score : hits.reduce((sum, hit) => sum + hit.score, 0) / hits.length
    if (graded < (rush ? RUSH_AVERAGE : COUNTS_FROM)) continue
    return { alert: true, at: index, score: graded, checks: hits.length, alone }
  }
  return { alert: false, counted }
}

/** The names the app and the phone use for a score (alert_policy.py and api/_push.ts). */
export function grade(score: number): { level: string; phoneTitle: string } {
  if (score < 70) return { level: 'Low', phoneTitle: 'Low alert' }
  if (score < 85) return { level: 'Alert', phoneTitle: 'Possible fight' }
  if (score < 95) return { level: 'Critical alert', phoneTitle: 'Fight detected' }
  return { level: 'Danger', phoneTitle: 'Fight detected' }
}
