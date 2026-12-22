// Copyright (c) 2026 CampusGuard. All rights reserved. Proprietary and confidential; see LICENSE.
/**
 * "School PC offline" alert. Called every few minutes by a Supabase schedule (supabase/pc-offline-alerts.sql)
 * with the secret in the x-cron-secret header. A PC that has not reported for OFFLINE_AFTER_MINUTES gets
 * ONE phone notification; it is re-armed automatically as soon as the PC reports again.
 */
import { timingSafeEqual } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { sendPush } from './_push.js'

const OFFLINE_AFTER_MINUTES = 10
const IGNORE_AFTER_DAYS = 7      // a PC that was switched off for good should not nag forever

export const offlineMessage = (names: string[], minutes: number) => ({
  title: names.length === 1 ? 'School PC offline' : `${names.length} school PCs offline`,
  body: names.length === 1
    ? `${names[0]} has not reported for ${minutes} minutes. Fights will not be detected until it is back.`
    : `${names.slice(0, 3).join(', ')}${names.length > 3 ? ' and more' : ''} have stopped reporting. Fights will not be detected until they are back.`,
})

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b))

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'Method not allowed.' }) }
  const secret = process.env.CRON_SECRET
  const given = typeof req.headers['x-cron-secret'] === 'string' ? req.headers['x-cron-secret'] : ''
  if (!secret || !given || !same(secret, given)) return res.status(401).json({ error: 'Not allowed.' })
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return res.status(503).json({ error: 'Not configured.' })
  try {
    const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
    const now = Date.now()
    const stale = new Date(now - OFFLINE_AFTER_MINUTES * 60_000).toISOString()
    const oldest = new Date(now - IGNORE_AFTER_DAYS * 86_400_000).toISOString()
    const { data: servers, error } = await db.from('account_servers')
      .select('user_id,server_id,server_name,last_seen,offline_notified_at')
      .lt('last_seen', stale).gt('last_seen', oldest).limit(500)
    if (error) { console.error('Offline check failed:', error.message); return res.status(500).json({ error: 'Check failed.' }) }
    // Not yet told about THIS outage: never told, or told before the PC last reported.
    const due = (servers ?? []).filter((s: any) => !s.offline_notified_at || new Date(s.offline_notified_at) < new Date(s.last_seen))
    const byUser = new Map<string, any[]>()
    for (const s of due) byUser.set(s.user_id, [...(byUser.get(s.user_id) ?? []), s])
    let notified = 0
    for (const [userId, list] of byUser) {
      const { data: devices } = await db.from('push_devices').select('token').eq('user_id', userId).limit(20)
      const tokens = (devices ?? []).map((d: any) => d.token)
      const minutes = Math.max(OFFLINE_AFTER_MINUTES, Math.round((now - Math.min(...list.map(s => new Date(s.last_seen).getTime()))) / 60_000))
      if (tokens.length) {
        const dead = await sendPush(tokens, offlineMessage(list.map(s => s.server_name || s.server_id), minutes))
        if (dead.length) await db.from('push_devices').delete().in('token', dead)
        notified++
      }
      // Mark as handled even with no phone registered, so it is not retried every few minutes.
      for (const s of list) await db.from('account_servers').update({ offline_notified_at: new Date().toISOString() }).eq('user_id', s.user_id).eq('server_id', s.server_id)
    }
    return res.status(200).json({ ok: true, offline: due.length, notified })
  } catch (error) {
    console.error('Offline check failed:', error instanceof Error ? error.message : 'Unknown error')
    return res.status(500).json({ error: 'Check failed.' })
  }
}
