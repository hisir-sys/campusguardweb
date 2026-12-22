// Copyright (c) 2026 CampusGuard. All rights reserved. Proprietary and confidential; see LICENSE.
// "Send a test alert": proves the whole alert path (website -> Firebase -> this phone) works.
import { createClient } from '@supabase/supabase-js'
import { tooManyRequests, withinLimit } from './_guard.js'
import { sendPush } from './_push.js'

export default async function handler(req: any, res: any) {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Vary', 'Authorization')
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'Method not allowed.' }) }
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return res.status(503).json({ error: 'Alerts are not configured.' })
  if (!process.env.FIREBASE_SERVICE_ACCOUNT) return res.status(503).json({ error: 'Phone alerts are not set up on the website yet (Firebase key missing).' })
  const bearer = typeof req.headers.authorization === 'string' && req.headers.authorization.startsWith('Bearer ') ? req.headers.authorization.slice(7) : ''
  if (!bearer) return res.status(401).json({ error: 'Sign in first.' })
  try {
    const db = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
    const { data: auth, error: authError } = await db.auth.getUser(bearer)
    if (authError || !auth.user) return res.status(401).json({ error: 'Your session is invalid. Please sign in again.' })
    const { data: access, error: accessError } = await db.from('access_applications').select('login_status,payment_status,status').eq('auth_user_id', auth.user.id).maybeSingle()
    if (accessError) return res.status(503).json({ error: 'Could not verify your account.' })
    const loginApproved = access?.login_status === 'approved' || (!access?.login_status && access?.status === 'approved')
    if (!loginApproved || access?.payment_status !== 'approved') return res.status(403).json({ error: 'Both login and payment approvals are required for CampusGuard access.' })
    if (!await withinLimit(db, req, 'push-test', 10, 3600, auth.user.id)) return tooManyRequests(res, 600)

    const { data: devices } = await db.from('push_devices').select('token').eq('user_id', auth.user.id).limit(20)
    const tokens = (devices ?? []).map((d: any) => d.token)
    if (!tokens.length) return res.status(409).json({ error: 'No phone is registered for alerts yet. Turn on alert notifications first.' })
    const stats = { sent: 0, failed: 0 }
    const dead = await sendPush(tokens, { title: 'CampusGuard test alert', body: 'If you can read this, alerts reach this phone.' }, stats)
    if (dead.length) await db.from('push_devices').delete().in('token', dead)
    if (!stats.sent) return res.status(502).json({ error: 'Firebase did not accept the test. Check the Firebase key on the website.' })
    return res.status(200).json({ ok: true, sent: stats.sent })
  } catch (error) {
    console.error('Push test failed:', error instanceof Error ? error.message : 'Unknown error')
    return res.status(500).json({ error: 'Could not send the test.' })
  }
}
