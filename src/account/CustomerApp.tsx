// Copyright (c) 2027 Retra. All rights reserved. Proprietary and confidential; see LICENSE.
import { useEffect, useState } from 'react'
import type { SupabaseClient } from '@supabase/supabase-js'
import { BellRing, Download, House, LogOut, Monitor, UserRound } from 'lucide-react'
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css'
import '@fontsource-variable/schibsted-grotesk/wght.css'
import './account.css'

type SyncServer = { server_id: string; server_name: string; app_version: string | null; cameras_total: number; cameras_ai_enabled: number; cameras_online: number | null; open_incidents: number; last_seen: string }
type SyncIncident = { server_id: string; incident_id: string; camera_name: string; happened_at: string; event: string; confidence: number; severity: string; status: string; has_footage: boolean }
type SyncData = { servers: SyncServer[]; incidents: SyncIncident[] }
type Profile = { email: string; full_name: string; school_name: string; phone: string; alert_phones: string[] }
type Tab = 'home' | 'alerts' | 'cameras' | 'desktop' | 'account'

const TABS = [
  { id: 'home', label: 'Home', icon: House },
  { id: 'alerts', label: 'Alerts', icon: BellRing },
  { id: 'cameras', label: 'Cameras', icon: Monitor },
  { id: 'desktop', label: 'Desktop app', short: 'App', icon: Download },
  { id: 'account', label: 'Account', icon: UserRound },
] as const

const timeAgo = (iso: string) => {
  const seconds = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000))
  if (seconds < 90) return 'just now'
  if (seconds < 5400) return `${Math.round(seconds / 60)} min ago`
  if (seconds < 129600) return `${Math.round(seconds / 3600)} h ago`
  return new Date(iso).toLocaleDateString()
}
const serverOnline = (server: SyncServer) => Date.now() - new Date(server.last_seen).getTime() < 3 * 60 * 1000
const when = (iso: string) => new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
const tone = (severity: string) => /high|critical/i.test(severity) ? 'high' : /med/i.test(severity) ? 'mid' : 'low'
const words = (value: string) => { const text = value.replace(/_/g, ' ').toLowerCase(); return text.charAt(0).toUpperCase() + text.slice(1) }

async function authed(supabase: SupabaseClient, url: string, init?: RequestInit) {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new Error('Please sign in again.')
  const response = await fetch(url, { ...init, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, cache: 'no-store' })
  const result = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(typeof result.error === 'string' ? result.error : 'Something went wrong.')
  return result
}

function useSyncData(supabase: SupabaseClient) {
  const [data, setData] = useState<SyncData | null>(null)
  const [error, setError] = useState('')
  const [loaded, setLoaded] = useState(false)
  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const result = await authed(supabase, '/api/sync-data')
        if (active) { setData(result as SyncData); setError('') }
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'Could not load synced data.')
      } finally { if (active) setLoaded(true) }
    }
    void load()
    const timer = window.setInterval(load, 30000)
    return () => { active = false; window.clearInterval(timer) }
  }, [supabase])
  return { data, error, loaded }
}

function Empty({ title, text }: { title: string; text: string }) {
  return <div className="ac-empty"><b>{title}</b><p>{text}</p></div>
}

function Incidents({ rows, servers }: { rows: SyncIncident[]; servers: SyncServer[] }) {
  const names = new Map(servers.map(server => [server.server_id, server.server_name]))
  return <ul className="ac-incidents">
    {rows.map(item => <li key={item.server_id + item.incident_id} className={'is-' + tone(item.severity)}>
      <details>
        <summary>
          <span className="ac-score"><b>{Math.round(item.confidence * 100)}%</b><i><i style={{ width: `${Math.round(item.confidence * 100)}%` }} /></i></span>
          <span className="ac-what"><b>{item.camera_name}</b><small>{when(item.happened_at)}</small></span>
          <span className={'ac-tag ac-status-' + item.status.toLowerCase()}>{words(item.status)}</span>
        </summary>
        <dl>
          <div><dt>Level</dt><dd>{words(item.severity)}</dd></div>
          <div><dt>School PC</dt><dd>{names.get(item.server_id) ?? '—'}</dd></div>
          <div><dt>Incident</dt><dd>{item.incident_id}</dd></div>
          <div><dt>Clip</dt><dd>{item.has_footage ? 'Saved on the school PC' : 'No clip saved'}</dd></div>
        </dl>
      </details>
    </li>)}
  </ul>
}

function Week({ incidents }: { incidents: SyncIncident[] }) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const day = new Date(); day.setHours(0, 0, 0, 0); day.setDate(day.getDate() - (6 - i))
    return { day, count: incidents.filter(x => new Date(x.happened_at).toDateString() === day.toDateString()).length }
  })
  const max = Math.max(1, ...days.map(d => d.count))
  return <div className="ac-week">
    {days.map(({ day, count }) => <div key={day.toISOString()} aria-label={`${day.toLocaleDateString()}: ${plural(count, 'incident')}`}>
      <b>{count}</b><span><i style={{ height: `${Math.max(3, count / max * 100)}%` }} /></span><small>{day.toLocaleDateString(undefined, { weekday: 'short' })}</small>
    </div>)}
  </div>
}

function Servers({ servers }: { servers: SyncServer[] }) {
  return <div className="ac-servers">
    {servers.map(server => {
      const online = serverOnline(server)
      const live = online ? server.cameras_online : 0
      return <article className="ac-card" key={server.server_id}>
        <header><h3>{server.server_name}</h3><span className={'ac-tag ' + (online ? 'is-ok' : 'is-off')}>{online ? 'Online' : 'Offline'}</span></header>
        <p className="ac-big">{live === null ? server.cameras_total : <>{live}<em> of {server.cameras_total}</em></>}</p>
        <p className="ac-muted">{live === null ? 'cameras registered' : 'cameras live'}</p>
        <div className="ac-dots" aria-hidden="true">{Array.from({ length: Math.min(server.cameras_total, 64) }, (_, i) => <i key={i} className={live !== null && i < live ? 'is-on' : ''} />)}</div>
        <dl>
          <div><dt>Detection on</dt><dd>{plural(server.cameras_ai_enabled, 'camera')}</dd></div>
          <div><dt>Open incidents</dt><dd>{server.open_incidents}</dd></div>
          <div><dt>Last update</dt><dd>{timeAgo(server.last_seen)}</dd></div>
          {server.app_version && <div><dt>App version</dt><dd>{server.app_version}</dd></div>}
        </dl>
      </article>
    })}
  </div>
}

function DownloadCard({ supabase }: { supabase: SupabaseClient }) {
  const [state, setState] = useState<{ approved: boolean; available: boolean } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => {
    authed(supabase, '/api/download-requests')
      .then(r => setState({ approved: r.login_status === 'approved' && r.payment_status === 'approved', available: Boolean(r.downloadAvailable) }))
      .catch(e => setError(e instanceof Error ? e.message : 'Could not check your download.'))
  }, [supabase])
  const download = async () => {
    setBusy(true); setError('')
    try { window.location.assign((await authed(supabase, '/api/secure-download')).url) }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not start the download.') }
    finally { setBusy(false) }
  }
  const note = !state ? 'Checking your access…' : !state.approved ? 'Your access is still waiting for approval.'
    : !state.available ? 'The installer is not uploaded yet. Message us and we will send it.' : 'Your installer is ready.'
  return <article className="ac-card ac-download">
    <div><h2>Retra for Windows</h2><p className="ac-muted">Connects your cameras and watches them on a PC in your school.</p></div>
    <button type="button" className="ac-btn" disabled={busy || !state?.approved || !state.available} onClick={() => void download()}><Download size={18} />{busy ? 'Preparing…' : 'Download installer'}</button>
    <p className="ac-muted" role="status">{error || note}</p>
  </article>
}

function AccountForm({ supabase, onSignOut }: { supabase: SupabaseClient; onSignOut: () => void }) {
  const [profile, setProfile] = useState<Profile | null>(null)
  const [alerts, setAlerts] = useState<string[]>([''])
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    authed(supabase, '/api/profile')
      .then((p: Profile) => { setProfile(p); setAlerts(p.alert_phones.length ? p.alert_phones : ['']) })
      .catch(e => setError(e instanceof Error ? e.message : 'Could not load your details.'))
  }, [supabase])
  if (!profile) return <article className="ac-card">{error ? <Empty title="Could not load your details" text={error} /> : <p className="ac-muted">Loading your details…</p>}<button type="button" className="ac-btn is-quiet" onClick={onSignOut}><LogOut size={16} />Log out</button></article>
  const set = (key: 'full_name' | 'school_name' | 'phone', value: string) => { setProfile({ ...profile, [key]: value }); setMessage('') }
  const save = async (event: React.FormEvent) => {
    event.preventDefault(); setBusy(true); setError(''); setMessage('')
    try {
      const next: Profile = await authed(supabase, '/api/profile', { method: 'PUT', body: JSON.stringify({ full_name: profile.full_name, school_name: profile.school_name, phone: profile.phone, alert_phones: alerts.filter(n => n.trim()) }) })
      setProfile(next); setAlerts(next.alert_phones.length ? next.alert_phones : ['']); setMessage('Saved. The phone and desktop apps will show the same details.')
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not save your details.') }
    finally { setBusy(false) }
  }
  return <form className="ac-form" onSubmit={save}>
    <article className="ac-card">
      <h2>Your details</h2>
      <p className="ac-muted">Signed in as {profile.email}</p>
      <label>Your name<input value={profile.full_name} maxLength={80} onChange={e => set('full_name', e.target.value)} placeholder="Full name" /></label>
      <label>School or college<input value={profile.school_name} maxLength={120} onChange={e => set('school_name', e.target.value)} placeholder="School name" /></label>
      <label>Your phone number<input value={profile.phone} maxLength={20} inputMode="tel" onChange={e => set('phone', e.target.value)} placeholder="+91 70000 00000" /></label>
    </article>
    <article className="ac-card">
      <h2>Alert numbers</h2>
      <p className="ac-muted">Up to five phone numbers that get alerts.</p>
      {alerts.map((number, index) => <div className="ac-number" key={index}>
        <input value={number} maxLength={20} inputMode="tel" placeholder="+91 70000 00000" aria-label={`Alert number ${index + 1}`} onChange={e => { setAlerts(alerts.map((n, i) => i === index ? e.target.value : n)); setMessage('') }} />
        {alerts.length > 1 && <button type="button" className="ac-link" onClick={() => setAlerts(alerts.filter((_, i) => i !== index))}>Remove</button>}
      </div>)}
      {alerts.length < 5 && <button type="button" className="ac-link" onClick={() => setAlerts([...alerts, ''])}>Add another number</button>}
    </article>
    <div className="ac-save">
      <button className="ac-btn" disabled={busy}>{busy ? 'Saving…' : 'Save details'}</button>
      <button type="button" className="ac-btn is-quiet" onClick={onSignOut}><LogOut size={16} />Log out</button>
      {error && <p className="ac-error" role="alert">{error}</p>}
      {message && <p className="ac-ok" role="status">{message}</p>}
    </div>
  </form>
}

const FILTERS = [
  { id: 'all', label: 'All', match: () => true },
  { id: 'new', label: 'Not reviewed', match: (s: string) => s === 'new' },
  { id: 'confirmed', label: 'Confirmed', match: (s: string) => s === 'confirmed' },
  { id: 'false', label: 'False alarms', match: (s: string) => s.startsWith('false') },
]

export default function CustomerApp({ supabase, onSignOut }: { supabase: SupabaseClient; onSignOut: () => void }) {
  const sync = useSyncData(supabase)
  const [tab, setTab] = useState<Tab>('home')
  const [filter, setFilter] = useState('all')
  const go = (next: Tab) => { setTab(next); window.scrollTo({ top: 0 }) }

  const servers = sync.data?.servers ?? []
  const incidents = sync.data?.incidents ?? []
  const synced = servers.length > 0
  const offline = servers.filter(server => !serverOnline(server))
  const open = servers.reduce((sum, server) => sum + server.open_incidents, 0)
  const total = servers.reduce((sum, server) => sum + server.cameras_total, 0)
  const known = servers.filter(server => server.cameras_online !== null)
  const live = known.reduce((sum, server) => sum + (serverOnline(server) ? server.cameras_online ?? 0 : 0), 0)
  const lastSeen = synced ? timeAgo(servers.map(server => server.last_seen).sort().slice(-1)[0]) : ''

  // The one sentence a staff member needs: is anything wrong right now?
  const status = !sync.loaded ? { tone: 'wait', title: 'Checking your school…', text: 'Fetching the latest from your PC.' }
    : !synced && sync.error ? { tone: 'warn', title: 'Could not load your data', text: sync.error }
    : !synced ? { tone: 'wait', title: 'Waiting for your first sync', text: 'Set up the desktop app and this page fills in by itself.' }
    : offline.length ? { tone: 'warn', title: offline.length === servers.length ? 'Your school PC is offline' : `${plural(offline.length, 'school PC')} offline`, text: `Cameras on ${offline.map(s => s.server_name).join(', ')} may not be watched. Check that Retra is running.` }
    : open ? { tone: 'alert', title: `${plural(open, 'incident')} to review`, text: 'Open Retra on your school PC to watch the clips and mark them.' }
    : { tone: 'ok', title: 'All quiet', text: 'Nothing is waiting for review.' }

  const rows = incidents.filter(item => (FILTERS.find(f => f.id === filter) ?? FILTERS[0]).match(item.status.toLowerCase()))

  return <div className="ac" id="top">
    <header className="ac-top">
      <div className="ac-wrap">
        <a className="ac-logo" href="#top" aria-label="Retra home" onClick={() => go('home')}><img src="/campusguard-logo.svg" alt="Retra" /></a>
        <nav aria-label="Your account">
          {TABS.map(tabItem => { const { id, label, icon: Icon } = tabItem; return  <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => go(id)}>
            <Icon size={19} aria-hidden="true" />{'short' in tabItem ? <><span className="ac-wide">{label}</span><span className="ac-narrow">{tabItem.short}</span></> : <span>{label}</span>}
            {id === 'alerts' && open > 0 && <em aria-label={`${open} to review`}>{open}</em>}
          </button> })}
        </nav>
        <button type="button" className="ac-link ac-out" onClick={onSignOut}><LogOut size={16} />Log out</button>
      </div>
    </header>

    <main className="ac-wrap ac-main" key={tab}>
      {tab === 'home' && <>
        <section className={'ac-hero is-' + status.tone}>
          <div aria-live="polite">
            <span className="ac-pulse" aria-hidden="true" />
            <h1>{status.title}</h1>
            <p>{status.text}</p>
            {synced && <small>Updated {lastSeen}</small>}
          </div>
          <dl>
            <div><dt>{known.length ? 'Cameras live' : 'Cameras'}</dt><dd>{!synced ? '—' : known.length ? <>{live}<em>/{total}</em></> : total}</dd></div>
            <div><dt>School PCs online</dt><dd>{synced ? <>{servers.length - offline.length}<em>/{servers.length}</em></> : '—'}</dd></div>
            <div><dt>To review</dt><dd>{synced ? open : '—'}</dd></div>
          </dl>
        </section>

        {!synced && sync.loaded && <section className="ac-grid">
          <article className="ac-card">
            <h2>Three steps to start</h2>
            <ol className="ac-steps">
              <li><b>Install Retra on a Windows PC in your school</b><span>Use the installer on the right.</span></li>
              <li><b>Sign in with this same account</b><span>Then add your cameras in the desktop app.</span></li>
              <li><b>Keep it running and turn on website sync</b><span>Camera counts and incidents appear here. Video stays on your PC.</span></li>
            </ol>
          </article>
          <DownloadCard supabase={supabase} />
        </section>}

        {synced && <section className="ac-grid">
          <article className="ac-card">
            <header><h2>Latest alerts</h2><button type="button" className="ac-link" onClick={() => go('alerts')}>See all</button></header>
            {incidents.length ? <Incidents rows={incidents.slice(0, 5)} servers={servers} /> : <Empty title="No incidents yet" text="They appear here with the camera, time and score." />}
          </article>
          <article className="ac-card">
            <h2>Last 7 days</h2>
            <p className="ac-muted">Incidents per day, from your latest {incidents.length < 100 ? 'synced records' : '100 records'}.</p>
            <Week incidents={incidents} />
          </article>
        </section>}
      </>}

      {tab === 'alerts' && <>
        <h1 className="ac-title">Alerts</h1>
        <div className="ac-chips" role="group" aria-label="Show">
          {FILTERS.map(f => <button key={f.id} type="button" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>{f.label} <em>{incidents.filter(x => f.match(x.status.toLowerCase())).length}</em></button>)}
        </div>
        {rows.length ? <article className="ac-card"><Incidents rows={rows} servers={servers} /></article>
          : <article className="ac-card"><Empty title={incidents.length ? 'Nothing under this filter' : 'No incidents yet'} text={sync.error || (incidents.length ? 'Choose another filter.' : 'When your school PC detects something, it shows up here.')} /></article>}
        <p className="ac-muted">To watch a clip or change a status, open Retra on your school PC.</p>
      </>}

      {tab === 'cameras' && <>
        <h1 className="ac-title">Cameras</h1>
        {synced ? <Servers servers={servers} /> : <article className="ac-card"><Empty title={sync.loaded ? 'No data has synced yet' : 'Loading…'} text={sync.error || 'Sign in to the desktop app with this account and keep it running.'} /></article>}
        <p className="ac-muted">Cameras are added and changed only in the desktop app.</p>
      </>}

      {tab === 'desktop' && <>
        <h1 className="ac-title">Desktop app</h1>
        <div className="ac-grid">
          <DownloadCard supabase={supabase} />
          <article className="ac-card">
            <h2>When an alert arrives</h2>
            <ol className="ac-steps">
              <li><b>Check the camera and time</b><span>Send someone to look.</span></li>
              <li><b>Watch the clip on the school PC</b><span>An alert can be wrong. It is not proof.</span></li>
              <li><b>Follow your school’s procedure</b><span>Then mark it confirmed or a false alarm.</span></li>
            </ol>
          </article>
        </div>
        <p className="ac-muted">Need help or want to change your plan? <a href="https://wa.me/917003276998?text=Hello%20Retra%2C%20I%20need%20help%20with%20my%20account." target="_blank" rel="noopener noreferrer">Message us on WhatsApp</a>.</p>
      </>}

      {tab === 'account' && <>
        <h1 className="ac-title">Account</h1>
        <AccountForm supabase={supabase} onSignOut={onSignOut} />
      </>}
    </main>
  </div>
}
