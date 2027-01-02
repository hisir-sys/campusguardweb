// Copyright (c) 2026 Retra. All rights reserved. Proprietary and confidential; see LICENSE.
import { useEffect, useRef, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import PrivacyPolicy from './PrivacyPolicy'
import Landing from './landing/Landing'
import CustomerApp from './account/CustomerApp'
import '@fontsource-variable/atkinson-hyperlegible-next/wght.css'
import '@fontsource-variable/schibsted-grotesk/wght.css'
import './admin.css'
import { FlowProgress, PasswordField, PasswordMeter } from './flow-ui'

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL || '',
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '',
  { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } },
)
import {
  ArrowLeft, ArrowRight, ArrowUpRight, Activity, BellRing, Check,
  LockKeyhole, ShieldCheck, X,
} from 'lucide-react'

type ModalName = 'access' | 'login' | null

function AccessModal({ close, onLogin }: { close: () => void; onLogin: () => void }) {
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [form, setForm] = useState({ name: '', email: '', password: '', organisation: '', role: '', purpose: '', website: '' })
  const [privacyConsent, setPrivacyConsent] = useState(false)
  const [step, setStep] = useState(0)
  const firstField = useRef<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null>(null)
  const mounted = useRef(false)
  const update = (key: keyof typeof form, value: string) => { setForm(current => ({ ...current, [key]: value })); setSubmitError('') }
  // Move focus to the new question so keyboard and screen-reader users follow along.
  useEffect(() => {
    if (!mounted.current) { mounted.current = true; return }
    firstField.current?.focus({ preventScroll: true })
  }, [step])
  const checkStep = (current: number, values: typeof form = form): string => {
    if (current === 0) {
      if (values.name.trim().length < 2) return 'Please tell us your name.'
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) return 'Please enter a work email we can reach you on.'
    }
    if (current === 1) {
      if (values.organisation.trim().length < 2) return 'Please tell us your school, college or organisation.'
      if (!values.role) return 'Please choose the role that fits you best.'
    }
    if (current === 2 && (values.password.length < 12 || values.password.length > 72)) return 'Please choose a password between 12 and 72 characters.'
    return ''
  }
  // Browser autofill can fill a box without React hearing about it, so read what is really in the fields.
  const readFields = (formElement: HTMLFormElement): typeof form => {
    const next = { ...form }
    const ids: Record<'name' | 'email' | 'organisation' | 'role' | 'password' | 'purpose', string> = { name: 'ap-name', email: 'ap-email', organisation: 'ap-org', role: 'ap-role', password: 'ap-pw', purpose: 'ap-purpose' }
    ;(Object.keys(ids) as Array<keyof typeof ids>).forEach(key => {
      const field = formElement.querySelector<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('#' + ids[key])
      if (field) next[key] = field.value
    })
    return next
  }
  const nextStep = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const values = readFields(event.currentTarget)
    setForm(values)
    const problem = checkStep(step, values)
    if (problem) { setSubmitError(problem); return }
    setSubmitError(''); setStep(current => Math.min(3, current + 1))
  }
  const submitApplication = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (submitting) return
    const values = readFields(event.currentTarget)
    if (!privacyConsent) { setSubmitError('Please agree to the Privacy Policy so we can process your application.'); return }
    for (const earlier of [0, 1, 2]) { const problem = checkStep(earlier, values); if (problem) { setSubmitError(problem); setStep(earlier); return } }
    setSubmitting(true)
    setSubmitError('')
    try {
      const response = await fetch('/api/access-applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...values, privacy_consent: privacyConsent, privacy_notice_version: '2026-11-15' }),
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) {
        if (result.field === 'password') setStep(2) // send them back to choose another password
        throw new Error(typeof result.error === 'string' ? result.error : 'We could not submit your application. Please try again.')
      }
      setSubmitted(true)
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Network error. Please check your connection and try again.')
    } finally {
      setSubmitting(false)
    }
  }
  return <div className="modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) close() }}>
    <section className="access-modal flow-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <button className="modal-close" onClick={close} aria-label="Close application"><X size={18} /></button>
      {submitted ? <div className="success-state"><span className="success-icon"><Check size={25} /></span><span className="eyebrow">Application received</span><h2 id="modal-title">You’re on our radar</h2><p>Thanks! Your application has been received. Please check your inbox and spam/junk folder—we’ll follow up by email with next steps. We aim to contact you within 24 hours. You can also reach us directly:</p><div className="success-contact-actions"><a className="button button-lime" href="https://wa.me/917003276998?text=Hello%20Retra%2C%20I%20submitted%20an%20early%20access%20application%20and%27d%20like%20to%20discuss%20a%20demo." target="_blank" rel="noopener noreferrer">WhatsApp: +91 70032 76998 <ArrowUpRight size={15}/></a><a className="button button-outline" href="https://mail.google.com/mail/?view=cm&fs=1&to=campusguard43%40gmail.com&su=Retra%20early%20access%20follow-up" target="_blank" rel="noopener noreferrer">Email: campusguard43@gmail.com <ArrowUpRight size={15}/></a></div><button className="button button-dark" onClick={close}>Back to Retra <ArrowRight size={16} /></button></div> :
      <div className="cf cf-modal">
        <FlowProgress step={step} total={4} />
        <h2 id="modal-title" className="cf-title">{['Who are we speaking to?', 'Where do you work?', 'Create a password.', 'One last thing.'][step]}</h2>
        <p className="cf-lede">{[
          'Applications are reviewed by a person before access is granted.',
          'Tell us a little about your institution.',
          'You will use this to log in once your application is approved.',
          'Tell us what you hope to evaluate, then send your application.',
        ][step]}</p>
        <form onSubmit={step === 3 ? submitApplication : nextStep} noValidate key={step}>
          {step === 0 && <>
            <label htmlFor="ap-name">Your name</label>
            <input id="ap-name" ref={el => { firstField.current = el }} autoComplete="name" maxLength={120} value={form.name} onChange={e => update('name', e.target.value)} placeholder="Full name" />
            <label htmlFor="ap-email">Work email</label>
            <input id="ap-email" type="email" inputMode="email" autoComplete="email" maxLength={254} value={form.email} onChange={e => update('email', e.target.value)} placeholder="you@institution.org" />
          </>}
          {step === 1 && <>
            <label htmlFor="ap-org">School, college or organisation</label>
            <input id="ap-org" ref={el => { firstField.current = el }} autoComplete="organization" maxLength={180} value={form.organisation} onChange={e => update('organisation', e.target.value)} placeholder="Where do you work?" />
            <label htmlFor="ap-role">Your role</label>
            <select id="ap-role" value={form.role} onChange={e => update('role', e.target.value)}><option value="">Choose a role</option><option>School / campus leadership</option><option>IT / security team</option><option>Facilities / operations</option><option>Research / evaluation</option><option>Individual / personal use</option><option>Other</option></select>
          </>}
          {step === 2 && <>
            <label htmlFor="ap-pw">Password</label>
            <PasswordField id="ap-pw" ref={el => { firstField.current = el }} value={form.password} onChange={value => update('password', value)} autoComplete="new-password" minLength={12} maxLength={72} placeholder="At least 12 characters" />
            <PasswordMeter length={form.password.length} />
          </>}
          {step === 3 && <>
            <label htmlFor="ap-purpose">What are you hoping to evaluate? <em>Optional</em></label>
            <textarea id="ap-purpose" ref={el => { firstField.current = el }} rows={3} maxLength={2000} value={form.purpose} onChange={e => update('purpose', e.target.value)} placeholder="A short description" />
            <input className="cf-hp" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={form.website} onChange={e => update('website', e.target.value)} />
            <label className="cf-consent" htmlFor="ap-consent"><input id="ap-consent" type="checkbox" checked={privacyConsent} onChange={e => { setPrivacyConsent(e.target.checked); setSubmitError('') }} /><span>I have read the <a href="/privacy" target="_blank" rel="noopener noreferrer">Privacy Policy</a> and agree to the use of my information for this application and account administration.</span></label>
          </>}
          {submitError && <p className="cf-error" role="alert">{submitError}</p>}
          <div className="cf-actions">
            {step > 0 ? <button type="button" className="cf-back" onClick={() => { setSubmitError(''); setStep(step - 1) }}><ArrowLeft size={14} /> Back</button> : <span />}
            {step < 3
              ? <button type="submit" className="button button-lime">Continue <ArrowRight size={15} /></button>
              : <button type="submit" className="button button-lime" disabled={submitting}>{submitting ? 'Submitting…' : 'Submit application'} <ArrowUpRight size={15} /></button>}
          </div>
          {step === 3 && <p className="cf-note"><LockKeyhole size={12} /> Your application is sent securely for review. Please do not include sensitive personal information.</p>}
        </form>
        <p className="cf-alt">Already have an account? <button type="button" onClick={onLogin}>Log in <ArrowUpRight size={13} /></button></p>
      </div>}
    </section>
  </div>
}


function PasswordResetPage() {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [ready, setReady] = useState(false)
  const [message, setMessage] = useState('Checking your recovery link…')
  const [done, setDone] = useState(false)

  useEffect(() => {
    let active = true
    const check = async () => {
      const { data, error } = await supabase.auth.getSession()
      if (!active) return
      if (error || !data.session) {
        setMessage('This recovery link is invalid or expired. Please request a new password-reset email and open the latest link.')
        return
      }
      setReady(true)
      setMessage('')
    }
    void check()
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return
      if (event === 'PASSWORD_RECOVERY' && session) {
        setReady(true)
        setMessage('')
      }
    })
    return () => { active = false; listener.subscription.unsubscribe() }
  }, [])

  const updatePassword = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return
    if (password.length < 12) { setMessage('Choose a password with at least 12 characters.'); return }
    if (password !== confirmPassword) { setMessage('The passwords do not match.'); return }
    setBusy(true)
    setMessage('')
    try {
      const { error } = await supabase.auth.updateUser({ password })
      if (error) throw error
      await supabase.auth.signOut()
      setReady(false)
      setDone(true)
      setPassword('')
      setConfirmPassword('')
      setMessage('Your password has been updated. Return to Retra and sign in with your new password.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'We could not update your password. Please request a new reset link and try again.')
    } finally { setBusy(false) }
  }

  return <main className="admin-page">
    <header className="admin-header"><a className="brand" href="/" aria-label="Retra home"><img className="brand-image" src="/campusguard-logo.svg" alt="Retra" /></a><span className="admin-label">Account security</span><a href="/" className="admin-back">Back to website ↗</a></header>
    <section className="admin-login access-modal" aria-labelledby="reset-title">
      <span className="eyebrow">Password recovery</span>
      <h1 id="reset-title">{done ? 'Password updated.' : 'Choose a new password.'}</h1>
      {message && <p className="form-note" role="status">{message}</p>}
      {ready && !done && <form onSubmit={updatePassword}>
        <label>New password<input required type="password" autoComplete="new-password" minLength={12} maxLength={72} value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 12 characters" /></label>
        <label>Confirm new password<input required type="password" autoComplete="new-password" minLength={12} maxLength={72} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Enter it again" /></label>
        <button className="button button-lime form-submit" type="submit" disabled={busy}>{busy ? 'Updating…' : 'Update password'} <ArrowUpRight size={16} /></button>
      </form>}
      <p className="account-prompt"><a href="/">Return to Retra</a></p>
    </section>
  </main>
}


function LoginModal({ close, onApply, onApproved }: { close: () => void; onApply: () => void; onApproved: () => void }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [checking, setChecking] = useState(false)
  const [message, setMessage] = useState('')
  const [messageKind, setMessageKind] = useState<'error' | 'info' | 'success'>('info')
  const [resetMode, setResetMode] = useState(false)
  const [step, setStep] = useState(0)
  const [problem, setProblem] = useState('')
  const firstField = useRef<HTMLInputElement | null>(null)
  const mounted = useRef(false)
  useEffect(() => {
    if (!mounted.current) { mounted.current = true; return }
    firstField.current?.focus({ preventScroll: true })
  }, [step, resetMode])
  const goToPassword = (event: React.FormEvent) => {
    event.preventDefault()
    const typed = (firstField.current?.value ?? email).trim() || email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(typed)) { setProblem('Please enter the email address you applied with.'); return }
    setEmail(typed); setProblem(''); setMessage(''); setStep(1)
  }

  const requestPasswordReset = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (checking) return
    setChecking(true)
    setMessage('')
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin + '/reset-password',
      })
      if (error) throw error
      setMessageKind('success')
      setMessage('If an account exists for that email, a password-reset link will be sent. Check your inbox and spam folder.')
    } catch (error) {
      setMessageKind('error')
      setMessage(error instanceof Error ? error.message : 'We could not request a reset email. Please try again.')
    } finally {
      setChecking(false)
    }
  }

  const signIn = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (checking) return
    const typedPassword = firstField.current?.value || password
    if (!typedPassword) { setMessageKind('error'); setMessage('Please enter your password.'); return }
    setChecking(true)
    setMessage('')
    if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) {
      setMessageKind('error')
      setMessage('Sign-in configuration is missing. Please contact the Retra administrator.')
      setChecking(false)
      return
    }
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: typedPassword })
      if (error || !data.session) throw new Error('Email or password is incorrect. If you have not applied yet, request early access first.')
      const response = await fetch('/api/access-status', {
        headers: { Authorization: `Bearer ${data.session.access_token}` },
        cache: 'no-store',
      })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) {
        await supabase.auth.signOut()
        throw new Error(typeof result.error === 'string' ? result.error : 'We could not verify your access status.')
      }
      if (result.access_granted !== true) {
        await supabase.auth.signOut()
        setMessageKind('info')
        if (result.status === 'missing') {
          setMessage('This account does not have a linked access application. Please request early access.')
        } else if (result.login_status === 'rejected' || result.payment_status === 'rejected') {
          setMessage('This application was not approved. Please contact the Retra team if you need help.')
        } else {
          const waiting = [result.login_status !== 'approved' ? 'login approval' : '', result.payment_status !== 'approved' ? 'payment approval' : ''].filter(Boolean)
          setMessage('Your application is received. Still awaiting ' + waiting.join(' and ') + '. Both approvals are required before you can sign in and use Retra.')
        }
        return
      }
      onApproved()
    } catch (error) {
      setMessageKind('error')
      setMessage(error instanceof Error ? error.message : 'Sign-in failed. Please try again.')
    } finally {
      setChecking(false)
    }
  }

  return <div className="modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) close() }}>
    <section className="access-modal login-modal flow-modal" role="dialog" aria-modal="true" aria-labelledby="login-title">
      <button className="modal-close" onClick={close} aria-label="Close login"><X size={18} /></button>
      <div className="cf cf-modal">
        {!resetMode && <FlowProgress step={step} total={2} />}
        <h2 id="login-title" className="cf-title">{resetMode ? 'Reset your password.' : step === 0 ? 'What’s your email?' : 'Enter your password.'}</h2>
        <p className="cf-lede">{resetMode ? 'We’ll send a secure reset link if an account exists for that email.' : step === 0 ? 'Use the email you gave when you requested early access.' : 'Your account is checked on the server before access is granted.'}</p>
        {message && <div className="login-prototype-note" role={messageKind === 'error' ? 'alert' : 'status'}><LockKeyhole size={16} /><span><b>{messageKind === 'success' ? 'Access approved' : messageKind === 'error' ? 'Could not sign in' : 'Access status'}</b><small>{message}</small></span></div>}
        {(resetMode || step === 0) && (
          <form onSubmit={resetMode ? requestPasswordReset : goToPassword} noValidate key={resetMode ? 'reset' : 'email'}>
            <label htmlFor="lg-email">Email address</label>
            <input id="lg-email" ref={firstField} type="email" inputMode="email" autoComplete="username" maxLength={254} value={email} onChange={e => { setEmail(e.target.value); setProblem('') }} placeholder="you@institution.org" />
            {problem && <p className="cf-error" role="alert">{problem}</p>}
            <div className="cf-actions">
              {resetMode ? <button type="button" className="cf-back" onClick={() => { setResetMode(false); setMessage(''); setProblem('') }}><ArrowLeft size={14} /> Back to log in</button> : <span />}
              <button type="submit" className="button button-lime" disabled={checking}>{resetMode ? (checking ? 'Sending…' : 'Send reset link') : 'Continue'} {resetMode ? <ArrowUpRight size={15} /> : <ArrowRight size={15} />}</button>
            </div>
          </form>
        )}
        {!resetMode && step === 1 && (
          <form onSubmit={signIn} noValidate key="password">
            <button type="button" className="cf-chip" onClick={() => { setStep(0); setMessage('') }} aria-label="Change email address">{email.trim()}<span>Change</span></button>
            <label htmlFor="lg-pw">Password</label>
            <PasswordField id="lg-pw" ref={firstField} value={password} onChange={setPassword} autoComplete="current-password" placeholder="Enter your password" />
            <div className="cf-actions">
              <button type="button" className="cf-back" onClick={() => { setStep(0); setMessage('') }}><ArrowLeft size={14} /> Back</button>
              <button type="submit" className="button button-lime" disabled={checking}>{checking ? 'Checking…' : 'Log in'} <ArrowUpRight size={15} /></button>
            </div>
          </form>
        )}
        <p className="cf-alt">{resetMode ? null : <>{step === 1 && <><button type="button" onClick={() => { setResetMode(true); setMessage(''); setProblem('') }}>Forgot password?</button> · </>}New to Retra? <button type="button" onClick={onApply}>Request early access <ArrowUpRight size={13} /></button></>}</p>
      </div>
    </section>
  </div>
}



function AdminPanel() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [ownerToken, setOwnerToken] = useState('')
  const [authenticated, setAuthenticated] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [applications, setApplications] = useState<Array<{id:string;name:string;email:string;organisation:string;role:string;purpose:string;status:string;login_status:string;payment_status:string;created_at:string}>>([])
  const [inquiries, setInquiries] = useState<Array<{id:string;name:string;email:string;organisation:string;topic:string;message:string;created_at:string}>>([])
  const [stats, setStats] = useState({ pending: 0, approved: 0, rejected: 0 })
  const [inquiryStats, setInquiryStats] = useState({ total: 0, pilots: 0, deployments: 0, multiSite: 0 })
  const [filter, setFilter] = useState('pending')
  const [section, setSection] = useState<'all' | 'applications' | 'inquiries'>('all')

  const applyAdminData = (result: any) => {
    setApplications(result.applications || [])
    setInquiries(result.inquiries || [])
    setStats(result.stats || { pending: 0, approved: 0, rejected: 0 })
    setInquiryStats(result.inquiryStats || { total: 0, pilots: 0, deployments: 0, multiSite: 0 })
  }
  // The newest token, so a long-open admin page never acts on an expired one.
  const freshToken = async () => {
    const { data } = await supabase.auth.getSession()
    return data.session?.access_token || ownerToken
  }

  const load = async (token = ownerToken) => {
    if (!token) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const response = await fetch('/api/admin-applications', { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' })
      const result = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(typeof result.error === 'string' ? result.error : 'Owner access could not be verified.')
      applyAdminData(result)
      setAuthenticated(true)
    } catch (e) {
      setAuthenticated(false)
      setOwnerToken('')
      setError(e instanceof Error ? e.message : 'Could not load admin data.')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    let active = true

    const restoreOwnerSession = async () => {
      try {
        const { data, error: sessionError } = await supabase.auth.getSession()
        if (!active || sessionError || !data.session) return
        if (!data.session.user.email_confirmed_at) return

        // The admin API still performs the authoritative ADMIN_EMAIL check.
        // Restoring a Supabase session alone never grants owner privileges.
        setOwnerToken(data.session.access_token)
        await load(data.session.access_token)
      } catch {
        if (active) {
          setAuthenticated(false)
          setOwnerToken('')
        }
      }
    }

    void restoreOwnerSession()

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return
      if (event === 'SIGNED_OUT' || !session) {
        setOwnerToken('')
        setAuthenticated(false)
      } else {
        // Keep API calls in sync when Supabase refreshes the access token.
        setOwnerToken(session.access_token)
      }
    })

    return () => {
      active = false
      authListener.subscription.unsubscribe()
    }
  }, [])

  const login = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    try {
      if (!import.meta.env.VITE_SUPABASE_URL || !import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) {
        throw new Error('Sign-in configuration is missing. Please contact the site administrator.')
      }
      const { data, error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
      if (signInError || !data.session) throw new Error(signInError ? `Supabase sign-in failed (${signInError.status ?? 'no status'}): ${signInError.message}` : 'Supabase sign-in returned no session. Check the project URL and publishable key, then try again.')
      if ((data.user.email ?? '').trim().toLowerCase() !== email.trim().toLowerCase() || !data.user.email_confirmed_at) {
        await supabase.auth.signOut()
        throw new Error('Use the verified owner account email to access administration.')
      }
      const token = data.session.access_token
      setOwnerToken(token)
      await load(token)
    } catch (e) {
      setAuthenticated(false)
      setError(e instanceof Error ? e.message : 'Could not sign in.')
    } finally {
      setBusy(false)
    }
  }

  const decide = async (id: string, decision: 'login' | 'payment', status: 'approved' | 'rejected') => {
    if (busy) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const token = await freshToken()
      if (!token) throw new Error('Your owner session has ended. Please sign in again.')
      const response = await fetch('/api/admin-applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ id, decision, status }),
      })
      const result = await response.json().catch(() => ({}))
      if (response.status === 401 || response.status === 403) {
        setAuthenticated(false); setOwnerToken('')
        throw new Error(typeof result.error === 'string' ? result.error + ' Please sign in again.' : 'Your owner session has ended. Please sign in again.')
      }
      if (!response.ok) throw new Error(typeof result.error === 'string' ? result.error : 'Could not update application.')
      // The server answers with the refreshed lists, so there is no second request to fail or to wipe this message.
      applyAdminData(result)
      const who = applications.find(item => item.id === id)
      setNotice(`${decision === 'login' ? 'Login' : 'Payment'} ${status === 'approved' ? 'approved' : 'rejected'}${who ? ` for ${who.name}` : ''}. App access starts only when both login and payment are approved.`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update application.')
    } finally {
      setBusy(false)
    }
  }

  const logout = async () => {
    await supabase.auth.signOut()
    setOwnerToken('')
    setPassword('')
    setAuthenticated(false)
    setApplications([])
    setInquiries([])
    setSection('applications')
  }

  const header = (
    <header className="admin-header">
      <a className="brand" href="/" aria-label="Retra home"><img className="brand-image" src="/campusguard-logo.svg" alt="Retra" /></a>
      <span className="admin-label">Private administration</span>
      <a href="/" className="admin-back">Back to website ↗</a>
    </header>
  )

  if (!authenticated) {
    return (
      <main className="admin-page">
        {header}
        <section className="admin-login access-modal">
          <span className="eyebrow">Owner access</span>
          <h1>Admin sign in</h1>
          <p>Sign in with the verified owner account. The server checks the account email against the configured owner email.</p>
          <form onSubmit={login}>
            <label>Owner email<input required type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} placeholder="Owner account email" /></label>
            <label>Owner account password<input required type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="Enter account password" /></label>
            <button className="button button-lime form-submit" type="submit" disabled={busy}>{busy ? 'Verifying…' : 'Sign in securely'} <ArrowUpRight size={16} /></button>
            {error && <p className="form-note" role="alert">{error}</p>}
          </form>
          <p className="form-note"><LockKeyhole size={12} /> Access requires a valid Supabase session, a verified email and an exact match with the server-side ADMIN_EMAIL setting.</p>
        </section>
      </main>
    )
  }

  const visibleApplications = applications.filter(app => filter === 'all' || (filter === 'pending' ? app.login_status === 'pending' || app.payment_status === 'pending' : filter === 'approved' ? app.login_status === 'approved' && app.payment_status === 'approved' : app.login_status === 'rejected' || app.payment_status === 'rejected'))
  const allNotifications = [
    ...applications.map(item => ({ id: 'application-' + item.id, kind: 'Access application', name: item.name, email: item.email, organisation: item.organisation, detail: [item.role, item.purpose].filter(Boolean).join(' · '), status: item.status, date: item.created_at, subject: 'Retra early access follow-up', body: 'Hello ' + item.name + ',\n\nThank you for your Retra early access application.\n\n[Add your update here: application status and next steps.]\n\nBest regards,\nRetra' })),
    ...inquiries.map(item => ({ id: 'inquiry-' + item.id, kind: 'Pilot inquiry', name: item.name, email: item.email, organisation: item.organisation, detail: [item.topic, item.message].filter(Boolean).join(' · '), status: 'new', date: item.created_at, subject: 'Retra inquiry follow-up: ' + item.topic, body: 'Hello ' + item.name + ',\n\nThank you for contacting Retra about ' + item.topic + '.\n\n[Add your response and next steps here.]\n\nBest regards,\nRetra' })),
  ].sort((a, b) => (Date.parse(b.date || '') || 0) - (Date.parse(a.date || '') || 0))
  const analyticsCounts = [
    { label: 'Access applications', value: applications.length },
    { label: 'Pilot inquiries', value: inquiries.length },
    { label: 'Pending approvals', value: applications.filter(x => x.login_status === 'pending' || x.payment_status === 'pending').length },
  ]
  const analyticsMax = Math.max(1, ...analyticsCounts.map(item => item.value))

  return (
    <main className="admin-page">
      {header}
      <section className="admin-content">
        <div className="admin-title-row">
          <div><span className="eyebrow">Owner console</span><h1>{section === 'all' ? 'All notifications' : section === 'applications' ? 'Applications' : 'Pilot inquiries'}</h1><p>Private owner workspace for access requests and pilot/deployment inquiries.</p></div>
          <button className="button button-outline" onClick={() => void logout()}>Log out</button>
        </div>
        <div className="admin-commandline">
          <div className="admin-live-indicator"><i /> Overview <span>Live data</span></div>
          <div className="admin-commandline-right"><span><Activity size={13} /> Owner analytics</span><span>{new Date().toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })}</span></div>
        </div>
        <div className="admin-stats admin-kpi-grid">
          <article className="admin-kpi admin-kpi-pending"><div className="admin-kpi-top"><span>Pending review</span><span className="admin-kpi-icon"><Activity size={16} /></span></div><strong>{stats.pending}</strong><small>{stats.pending === 1 ? 'Application needs' : 'Applications need'} attention</small><div className="admin-kpi-spark" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} />)}</div></article>
          <article className="admin-kpi admin-kpi-approved"><div className="admin-kpi-top"><span>Approved access</span><span className="admin-kpi-icon"><Check size={16} /></span></div><strong>{stats.approved}</strong><small>Approved customer accounts</small><div className="admin-kpi-spark" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} />)}</div></article>
          <article className="admin-kpi admin-kpi-rejected"><div className="admin-kpi-top"><span>Rejected</span><span className="admin-kpi-icon"><X size={16} /></span></div><strong>{stats.rejected}</strong><small>Applications declined</small><div className="admin-kpi-spark" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} />)}</div></article>
          <article className="admin-kpi admin-kpi-inquiries"><div className="admin-kpi-top"><span>Total inquiries</span><span className="admin-kpi-icon"><BellRing size={16} /></span></div><strong>{inquiryStats.total}</strong><small>Potential customer conversations</small><div className="admin-kpi-spark" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} />)}</div></article>
        </div>
        <div className="admin-analytics-grid">
          <article className="admin-analytics-card admin-status-chart">
            <div className="admin-panel-top"><div><span className="admin-panel-eyebrow">Application health</span><h2>Access distribution</h2></div><span className="admin-panel-tag">All records</span></div>
            <div className="admin-chart-body">
              <div className="admin-donut" style={{ '--pending-share': `${stats.pending / Math.max(1, stats.pending + stats.approved + stats.rejected) * 100}%`, '--approved-share': `${stats.approved / Math.max(1, stats.pending + stats.approved + stats.rejected) * 100}%` } as React.CSSProperties} role="img" aria-label={`Application distribution: ${stats.pending} pending, ${stats.approved} approved, ${stats.rejected} rejected`}>
                <div><strong>{stats.pending + stats.approved + stats.rejected}</strong><span>applications</span></div>
              </div>
              <div className="admin-chart-legend">
                <div><i className="legend-pending" /><span>Pending</span><b>{stats.pending}</b></div>
                <div><i className="legend-approved" /><span>Approved</span><b>{stats.approved}</b></div>
                <div><i className="legend-rejected" /><span>Rejected</span><b>{stats.rejected}</b></div>
              </div>
            </div>
            <p className="admin-chart-footnote">Distribution is calculated from the current application records.</p>
          </article>
          <article className="admin-analytics-card admin-activity-card">
            <div className="admin-panel-top"><div><span className="admin-panel-eyebrow">Workspace snapshot</span><h2>Incoming activity</h2></div><span className="admin-panel-tag"><i /> Current</span></div>
            <div className="admin-activity-total"><strong>{applications.length + inquiries.length}</strong><span>records currently loaded</span></div>
            <div className="admin-activity-bars" aria-label="Current record counts">
              <div className="admin-activity-row"><span>Applications</span><div><i style={{ width: `${Math.max(4, applications.length / Math.max(applications.length, inquiries.length, 1) * 100)}%` }} /></div><b>{applications.length}</b></div>
              <div className="admin-activity-row"><span>Inquiries</span><div><i style={{ width: `${Math.max(4, inquiries.length / Math.max(applications.length, inquiries.length, 1) * 100)}%` }} /></div><b>{inquiries.length}</b></div>
            </div>
            <div className="admin-activity-note"><Activity size={15} /><span>Counts update when the owner console refreshes.</span></div>
          </article>
        </div>
        <div className="admin-list-heading">
          <h2>Owner workspace</h2>
          <div className="admin-toolbar">
            <select aria-label="Admin section" value={section} onChange={e => setSection(e.target.value as 'all' | 'applications' | 'inquiries')}>
              <option value="all">All notifications</option><option value="applications">Access applications</option><option value="inquiries">Pilot inquiries</option>
            </select>
            <button className="button button-outline" onClick={() => void load()} disabled={busy}>Refresh</button>
          </div>
        </div>
        {notice && <p className="admin-notice" role="status">{notice}</p>}
        {error && <p className="admin-error" role="alert">{error}</p>}

        {section === 'all' && (
          <div className="admin-section">
            <div className="admin-list-heading"><h2>All incoming activity</h2><p>Applications and pilot inquiries, newest first.</p></div>
            <div className="admin-application-list">
              {allNotifications.map(item => (
                <article className="admin-application" key={item.id}>
                  <div className="admin-application-main"><div><span className="admin-panel-eyebrow">{item.kind}</span><h3>{item.name}</h3><a href={'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(item.email) + '&su=' + encodeURIComponent(item.subject) + '&body=' + encodeURIComponent(item.body)} target="_blank" rel="noopener noreferrer">{item.email}</a></div><span className={'admin-status status-' + (item.status === 'new' ? 'pending' : item.status)}>{item.status}</span></div>
                  <dl><div><dt>Organisation / product</dt><dd>{item.organisation || '—'}</dd></div><div><dt>Received</dt><dd>{item.date ? new Date(item.date).toLocaleString() : '—'}</dd></div></dl>
                  {item.detail && <p className="admin-purpose">{item.detail}</p>}
                  <div className="admin-actions"><a className="button button-outline" href={'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(item.email) + '&su=' + encodeURIComponent(item.subject) + '&body=' + encodeURIComponent(item.body)} target="_blank" rel="noopener noreferrer">Reply by email <ArrowUpRight size={15}/></a></div>
                  {item.kind === 'Access application' && <div className="admin-actions admin-notification-decisions"><span>Login: reviewed in Applications</span><span>Payment: reviewed in Applications</span><a className="button button-outline" href="#admin-applications" onClick={() => setSection('applications')}>Review approvals</a></div>}
                </article>
              ))}
              {allNotifications.length === 0 && <div className="admin-empty"><BellRing size={25}/><h3>No notifications yet</h3><p>New access applications and pilot inquiries will appear here.</p></div>}
            </div>
          </div>
        )}
        {section === 'applications' && (
          <div className="admin-section">
            <div className="admin-list-heading">
              <h2>Access requests</h2>
              <select aria-label="Application status filter" value={filter} onChange={e => setFilter(e.target.value)}>
                <option value="pending">Pending</option><option value="all">All applications</option><option value="approved">Approved</option><option value="rejected">Rejected</option>
              </select>
            </div>
            <div className="admin-application-list">
              {visibleApplications.map(app => (
                <article className="admin-application" key={app.id}>
                  <div className="admin-application-main"><div><h3>{app.name}</h3><a href={'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(app.email)} target="_blank" rel="noopener noreferrer">{app.email}</a></div><span className={'admin-status status-' + (app.login_status === 'rejected' || app.payment_status === 'rejected' ? 'rejected' : app.login_status === 'approved' && app.payment_status === 'approved' ? 'approved' : 'pending')}>{app.login_status === 'approved' && app.payment_status === 'approved' ? 'access approved' : app.login_status === 'rejected' || app.payment_status === 'rejected' ? 'rejected' : 'awaiting approvals'}</span></div>
                  <dl><div><dt>Organisation</dt><dd>{app.organisation}</dd></div><div><dt>Role</dt><dd>{app.role}</dd></div><div><dt>Submitted</dt><dd>{app.created_at ? new Date(app.created_at).toLocaleString() : '—'}</dd></div></dl>
                  {app.purpose && <p className="admin-purpose">{app.purpose}</p>}
                  <div className="admin-actions"><a className="button button-outline" href={'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(app.email) + '&su=' + encodeURIComponent('Retra early access follow-up') + '&body=' + encodeURIComponent('Hello ' + app.name + ',\n\nThank you for your Retra early access application. We are following up about your request.\n\nBest regards,\nRetra')} target="_blank" rel="noopener noreferrer">Reply by email <ArrowUpRight size={15} /></a></div>
                  <div className="admin-approval-grid">
                    <div className="admin-approval-row"><div><b>Login approval</b><span className={'admin-status status-' + app.login_status}>{app.login_status}</span></div><button className="button button-lime" disabled={busy || app.login_status === 'approved'} onClick={() => void decide(app.id, 'login', 'approved')}><Check size={14}/> Approve login</button><button className="button button-outline" disabled={busy || app.login_status === 'rejected'} onClick={() => void decide(app.id, 'login', 'rejected')}><X size={14}/> Reject</button></div>
                    <div className="admin-approval-row"><div><b>Payment approval</b><span className={'admin-status status-' + app.payment_status}>{app.payment_status}</span></div><button className="button button-lime" disabled={busy || app.payment_status === 'approved'} onClick={() => { if (!window.confirm('Confirm that payment has been received before approving payment?')) return; void decide(app.id, 'payment', 'approved') }}><Check size={14}/> Confirm payment</button><button className="button button-outline" disabled={busy || app.payment_status === 'rejected'} onClick={() => void decide(app.id, 'payment', 'rejected')}><X size={14}/> Reject</button></div>
                  </div>
                </article>
              ))}
              {visibleApplications.length === 0 && <div className="admin-empty"><ShieldCheck size={25} /><h3>No applications here</h3><p>New requests will appear here after someone submits the access form.</p></div>}
            </div>
          </div>
        )}


        {section === 'inquiries' && (
          <div className="admin-section">
            <div className="admin-stats inquiry-stats">
              <article><span>All inquiries</span><strong>{inquiryStats.total}</strong></article>
              <article><span>Pilot details</span><strong>{inquiryStats.pilots}</strong></article>
              <article><span>Deployment</span><strong>{inquiryStats.deployments}</strong></article>
              <article><span>Multi-site</span><strong>{inquiryStats.multiSite}</strong></article>
            </div>
            <div className="admin-application-list">
              {inquiries.map(item => (
                <article className="admin-application" key={item.id}>
                  <div className="admin-application-main"><div><h3>{item.name}</h3><a href={'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(item.email)} target="_blank" rel="noopener noreferrer">{item.email}</a></div><span className="admin-status status-approved">{item.topic}</span></div>
                  <dl><div><dt>Organisation</dt><dd>{item.organisation}</dd></div><div><dt>Received</dt><dd>{item.created_at ? new Date(item.created_at).toLocaleString() : '—'}</dd></div></dl>
                  {item.message && <p className="admin-purpose">{item.message}</p>}
                  <div className="admin-actions"><a className="button button-outline" href={'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(item.email) + '&su=' + encodeURIComponent('Retra inquiry follow-up: ' + item.topic) + '&body=' + encodeURIComponent('Hello ' + item.name + ',\n\nThank you for contacting Retra about ' + item.topic + '.\n\nBest regards,\nRetra')} target="_blank" rel="noopener noreferrer">Reply by email <ArrowUpRight size={15} /></a></div>
                </article>
              ))}
              {inquiries.length === 0 && <div className="admin-empty"><ShieldCheck size={25} /><h3>No inquiries yet</h3><p>New pilot and deployment inquiries will appear here after submission.</p></div>}
            </div>
          </div>
        )}
        <section className="admin-section" aria-labelledby="admin-analytics-title">
          <div className="admin-list-heading"><div><h2 id="admin-analytics-title">Activity &amp; scaling analytics</h2><p>Live totals from loaded records; these are operational request metrics, not visitor/page-view tracking.</p></div></div>
          <div className="admin-stats admin-kpi-grid">
            {analyticsCounts.map(item => <article className="admin-kpi" key={item.label}><div className="admin-kpi-top"><span>{item.label}</span><span className="admin-kpi-icon"><Activity size={16}/></span></div><strong>{item.value}</strong><small>Current records</small><div className="admin-kpi-spark" aria-hidden="true">{Array.from({length:10},(_,i)=><i key={i}/>)}</div></article>)}
          </div>
          <article className="admin-analytics-card" style={{ marginTop: 18 }}>
            <div className="admin-panel-top"><div><span className="admin-panel-eyebrow">Request volume</span><h2>Current workload by category</h2></div><span className="admin-panel-tag">Current snapshot</span></div>
            <div style={{ display: 'grid', gap: 18, padding: '18px 0' }}>
              {analyticsCounts.map(item => <div key={item.label} style={{ display: 'grid', gridTemplateColumns: 'minmax(120px, 1fr) 3fr auto', gap: 14, alignItems: 'center' }}><span>{item.label}</span><div style={{ height: 10, borderRadius: 999, background: 'var(--admin-border, #252b35)', overflow: 'hidden' }}><div style={{ width: (item.value / analyticsMax * 100) + '%', height: '100%', borderRadius: 999, background: 'var(--lime, #c7ff45)', transition: 'width .3s ease' }}/></div><strong>{item.value}</strong></div>)}
            </div>
            <p className="admin-chart-footnote">Refresh the admin console to update totals. Historical traffic, unique visitors and page views require a separate analytics provider.</p>
          </article>
        </section>
      </section>
    </main>
  )
}

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [modal, setModal] = useState<ModalName>(null)
  useEffect(() => {
    if (!modal) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const dialog = document.querySelector<HTMLElement>('[role="dialog"]')
    const firstFocusable = dialog?.querySelector<HTMLElement>('button, a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])')
    firstFocusable?.focus()
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setModal(null); return }
      if (event.key !== 'Tab' || !dialog) return
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'))
      if (!focusable.length) return
      const first = focusable[0], last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => { document.body.style.overflow = previousOverflow; window.removeEventListener('keydown', handleKeyDown) }
  }, [modal])
  const signOut = async () => { await supabase.auth.signOut(); setIsAuthenticated(false); setModal(null); window.scrollTo({ top: 0, behavior: 'auto' }) }
  useEffect(() => {
    let cancelled = false
    const restoreSession = async () => {
      const { data } = await supabase.auth.getSession()
      const session = data.session
      if (!session) return
      try {
        const response = await fetch('/api/access-status', { headers: { Authorization: 'Bearer ' + session.access_token }, cache: 'no-store' })
        const result = await response.json().catch(() => ({}))
        if (!cancelled && response.ok && result.status === 'approved') setIsAuthenticated(true)
        else if (!cancelled) await supabase.auth.signOut()
      } catch { if (!cancelled) await supabase.auth.signOut() }
    }
    void restoreSession()
    return () => { cancelled = true }
  }, [])
  const openAccess = () => setModal('access')
  if (window.location.pathname.replace(/\/+$/, '') === '/privacy') return <PrivacyPolicy />
  if (window.location.pathname.replace(/\/+$/, '') === '/admin') return <AdminPanel />
  if (window.location.pathname.replace(/\/+$/, '') === '/reset-password') return <PasswordResetPage />
  if (!isAuthenticated) return <>
    <Landing onLogin={() => setModal('login')} onApply={openAccess} />
    {modal && <div className="rt-modals">
      {modal === 'access' && <AccessModal close={() => setModal(null)} onLogin={() => setModal('login')} />}
      {modal === 'login' && <LoginModal close={() => setModal(null)} onApply={() => setModal('access')} onApproved={() => { setIsAuthenticated(true); setModal(null); window.scrollTo({ top: 0, behavior: 'auto' }) }} />}
    </div>}
  </>
  return <CustomerApp supabase={supabase} onSignOut={() => void signOut()} />
}

export default App
