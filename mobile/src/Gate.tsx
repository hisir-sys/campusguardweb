// Copyright (c) 2026 CampusGuard. All rights reserved. Proprietary and confidential; see LICENSE.
// What people see before they have full access: the welcome page, the application form and the status page.
import { useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Linking, Platform, Pressable as RNPressable, RefreshControl, ScrollView, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ApiError, submitApplication } from './api';
import { API_BASE } from './config';
import { LogoMark } from './Logo';
import { applicationProblem, approvalSteps, isRejected, ROLES, type AccessStatus, type Decision } from './access';
import { makeStyles } from './styles';
import { firstName } from './theme';
import { Frost, Press, Reveal } from './ui';
import { fonts, useTheme } from './useTheme';

const WHATSAPP = 'https://wa.me/917003276998';
const EMAIL = 'mailto:campusguard43@gmail.com?subject=CampusGuard%20enquiry';
const chat = (text: string) => `${WHATSAPP}?text=${encodeURIComponent(text)}`;

function useS() {
  const p = useTheme();
  return { p, s: useMemo(() => makeStyles(p), [p]) };
}

const FEATURES: { icon: React.ComponentProps<typeof Ionicons>['name']; title: string; text: string }[] = [
  { icon: 'videocam-outline', title: 'Works with the cameras you have', text: 'No new hardware. CampusGuard reads your existing CCTV.' },
  { icon: 'flash-outline', title: 'Spots a fight as it starts', text: 'AI watches every camera so nobody has to watch dozens of screens.' },
  { icon: 'notifications-outline', title: 'Tells the right person, quickly', text: 'Alerts reach staff on WhatsApp and in this app, with a video clip.' },
  { icon: 'document-text-outline', title: 'Evidence for a fair review', text: 'Every incident is logged with a timeline so people, not the AI, decide what happened.' },
  { icon: 'lock-closed-outline', title: 'Video stays with you', text: 'Footage stays on the school PC or server.' },
];

const STEPS = [
  ['1', 'Apply', 'Create your account with the form in this app.'],
  ['2', 'We review', 'We check your application and approve your account.'],
  ['3', 'Agree your plan', 'Message us to agree cameras, scope and payment.'],
  ['4', 'Go live', 'Once payment is confirmed this app shows your computers and alerts.'],
];

const PLANS = [
  { name: 'Starter', price: '₹2,500–8,000', note: '4–10 cameras · email support' },
  { name: 'Professional', price: '₹8,000–15,000', note: '10–20 cameras · email + WhatsApp support', featured: true },
  { name: 'Enterprise', price: '₹15,000–30,000', note: '20–40 cameras · on-site support' },
];

function Brand() {
  const { s } = useS();
  return <View style={s.loginBrand}><LogoMark size={34} /><Text style={s.loginWordmark}>CampusGuard</Text></View>;
}

function Contact({ topic }: { topic: string }) {
  const { s } = useS();
  return (
    <View style={{ gap: 10 }}>
      <Press style={s.button} onPress={() => Linking.openURL(chat(topic))}><Ionicons name="logo-whatsapp" size={18} color="#fff" /><Text style={s.buttonText}>Message us on WhatsApp</Text></Press>
      <Press style={[s.button, s.buttonGhost]} onPress={() => Linking.openURL(EMAIL)}><Text style={[s.buttonText, s.buttonGhostText]}>Email us</Text></Press>
    </View>
  );
}

// ---------------------------------------------------------------- welcome
export function Welcome({ onSignIn, onApply }: { onSignIn: () => void; onApply: () => void }) {
  const { p, s } = useS();
  return (
    <ScrollView contentContainerStyle={s.loginScroll} showsVerticalScrollIndicator={false}>
      <Reveal>
        <Brand />
        <Text style={s.loginHeadline}>Spot a fight as it starts.</Text>
        <Text style={[s.dim, { marginBottom: 22 }]}>CampusGuard turns the CCTV cameras your school already has into an always-on safety layer. It watches every feed, and tells the right person the moment a fight begins.</Text>
        <View style={{ gap: 10 }}>
          <Press style={s.button} onPress={onApply}><Text style={s.buttonText}>Apply for access</Text></Press>
          <Press style={[s.button, s.buttonGhost]} onPress={onSignIn}><Text style={[s.buttonText, s.buttonGhostText]}>Sign in</Text></Press>
        </View>
      </Reveal>

      <Text style={s.section}>What it does</Text>
      <Frost style={[s.card, { gap: 16, marginTop: 10 }]}>
        {FEATURES.map((f) => (
          <View key={f.title} style={{ flexDirection: 'row', gap: 14, alignItems: 'flex-start' }}>
            <View style={s.setIcon}><Ionicons name={f.icon} size={22} color={p.text} /></View>
            <View style={{ flex: 1 }}><Text style={s.title}>{f.title}</Text><Text style={s.muted}>{f.text}</Text></View>
          </View>
        ))}
      </Frost>

      <Text style={s.section}>How getting access works</Text>
      <Frost style={[s.card, { gap: 14, marginTop: 10 }]}>
        {STEPS.map(([n, title, text]) => (
          <View key={n} style={{ flexDirection: 'row', gap: 14, alignItems: 'flex-start' }}>
            <View style={s.avatar}><Text style={s.avatarText}>{n}</Text></View>
            <View style={{ flex: 1 }}><Text style={s.title}>{title}</Text><Text style={s.muted}>{text}</Text></View>
          </View>
        ))}
      </Frost>

      <Text style={s.section}>Plans</Text>
      <View style={{ gap: 10, marginTop: 10 }}>
        {PLANS.map((plan) => (
          <Frost key={plan.name} style={s.card}>
            <View style={s.rowBetween}>
              <Text style={s.h2}>{plan.name}</Text>
              {plan.featured ? <Text style={[s.chip, { backgroundColor: p.lav, color: p.text }]}>MOST POPULAR</Text> : null}
            </View>
            <Text style={[s.heroNumber, { fontSize: 30, lineHeight: 36, letterSpacing: -1 }]}>{plan.price}<Text style={s.muted}> /month</Text></Text>
            <Text style={s.muted}>{plan.note}</Text>
          </Frost>
        ))}
        <Text style={s.muted}>These are indicative monthly ranges, not an online checkout. We agree camera count, scope and final pricing with you directly.</Text>
      </View>

      <Text style={s.section}>Talk to us</Text>
      <View style={{ marginTop: 10 }}><Contact topic="Hello CampusGuard, I'd like to know more about your plans." /></View>
      <Press onPress={() => Linking.openURL(`${API_BASE}/privacy`)} style={{ paddingVertical: 22, alignItems: 'center' }}>
        <Text style={s.muted}>Privacy Policy</Text>
      </Press>
    </ScrollView>
  );
}

// ---------------------------------------------------------------- apply
export function Apply({ onBack, onSignIn }: { onBack: () => void; onSignIn: () => void }) {
  const { p, s } = useS();
  const [form, setForm] = useState({ name: '', email: '', organisation: '', role: '', purpose: '', password: '', consent: false });
  const [shown, setShown] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [done, setDone] = useState(false);
  const set = (key: keyof typeof form) => (value: string | boolean) => { setForm((old) => ({ ...old, [key]: value })); setMessage(''); };

  const submit = async () => {
    const problem = applicationProblem(form);
    if (problem) { setMessage(problem); return; }
    setBusy(true); setMessage('');
    try { await submitApplication(form); setDone(true); }
    catch (failure) { setMessage(failure instanceof ApiError ? failure.message : 'We could not submit your application. Please try again.'); }
    setBusy(false);
  };

  if (done) {
    return (
      <ScrollView contentContainerStyle={s.loginScroll}>
        <Brand />
        <Frost style={s.card}>
          <Ionicons name="checkmark-circle-outline" size={44} color={p.good} />
          <Text style={s.loginTitle}>Thanks{form.name.trim() ? `, ${form.name.trim().split(/\s+/)[0]}` : ''}. It's with us.</Text>
          <Text style={[s.dim, { marginBottom: 10 }]}>Your account is created and your application is waiting for review. Sign in any time to see where it stands.</Text>
          <Press style={s.button} onPress={onSignIn}><Text style={s.buttonText}>Sign in</Text></Press>
        </Frost>
      </ScrollView>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={s.loginScroll} keyboardShouldPersistTaps="handled">
        <Press onPress={onBack} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 18 }}>
          <Ionicons name="chevron-back" size={20} color={p.text} /><Text style={[s.dim, { color: p.text }]}>Back</Text>
        </Press>
        <Frost style={s.card}>
          <Text style={s.label}>REQUEST ACCESS</Text>
          <Text style={s.loginTitle}>Create your account</Text>
          <Text style={[s.muted, { marginBottom: 4 }]}>Tell us about your campus. We review every application, then you can sign in and follow its status.</Text>
          {message ? <Text style={[s.dim, { color: p.bad }]}>{message}</Text> : null}

          <Text style={s.fieldLabel}>Full name</Text>
          <TextInput style={s.input} placeholder="Your name" placeholderTextColor={p.muted} autoComplete="name" value={form.name} onChangeText={set('name')} />
          <Text style={s.fieldLabel}>Email address</Text>
          <TextInput style={s.input} placeholder="you@institution.org" placeholderTextColor={p.muted} autoCapitalize="none" autoComplete="email" keyboardType="email-address" value={form.email} onChangeText={set('email')} />
          <Text style={s.fieldLabel}>Organisation</Text>
          <TextInput style={s.input} placeholder="School or institution" placeholderTextColor={p.muted} value={form.organisation} onChangeText={set('organisation')} />

          <Text style={s.fieldLabel}>Your role</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {ROLES.map((role) => {
              const on = form.role === role;
              return (
                <Press key={role} onPress={() => set('role')(role)} style={[{ borderRadius: 999, borderWidth: 1, borderColor: p.line, backgroundColor: p.field, paddingHorizontal: 14, paddingVertical: 9 }, on && { backgroundColor: p.text, borderColor: p.text }]}>
                  <Text style={{ color: on ? p.bg : p.textDim, fontFamily: fonts.bodyMedium, fontSize: 13 }}>{role}</Text>
                </Press>
              );
            })}
          </View>

          <Text style={s.fieldLabel}>What would you like to use CampusGuard for? (optional)</Text>
          <TextInput style={[s.input, { minHeight: 84, textAlignVertical: 'top' }]} multiline maxLength={2000} placeholder="Number of cameras, what you want to watch over…" placeholderTextColor={p.muted} value={form.purpose} onChangeText={set('purpose')} />

          <Text style={s.fieldLabel}>Password (12–72 characters)</Text>
          <View>
            <TextInput style={[s.input, { paddingRight: 52 }]} placeholder="Choose a strong password" placeholderTextColor={p.muted} secureTextEntry={!shown} autoCapitalize="none" autoComplete="new-password" maxLength={72} value={form.password} onChangeText={set('password')} />
            <RNPressable onPress={() => setShown(!shown)} hitSlop={10} style={{ position: 'absolute', right: 16, top: 0, bottom: 0, justifyContent: 'center' }}>
              <Ionicons name={shown ? 'eye-off-outline' : 'eye-outline'} size={22} color={p.muted} />
            </RNPressable>
          </View>

          <RNPressable onPress={() => set('consent')(!form.consent)} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start', marginTop: 18 }}>
            <Ionicons name={form.consent ? 'checkbox' : 'square-outline'} size={24} color={form.consent ? p.text : p.muted} />
            <Text style={[s.muted, { flex: 1 }]}>I have read the <Text style={{ color: p.text, fontFamily: fonts.bodyBold }} onPress={() => Linking.openURL(`${API_BASE}/privacy`)}>Privacy Policy</Text> and agree to the use of my information for this application and account administration.</Text>
          </RNPressable>

          <Press style={[s.button, { marginTop: 18 }, busy && s.disabled]} onPress={submit} disabled={busy}>
            {busy ? <ActivityIndicator color={p.onAccent} /> : <Text style={s.buttonText}>Submit application</Text>}
          </Press>
          <Press onPress={onSignIn} style={{ paddingVertical: 14, alignItems: 'center' }}>
            <Text style={s.dim}>Already applied? <Text style={{ color: p.text, fontFamily: fonts.bodyBold }}>Sign in</Text></Text>
          </Press>
        </Frost>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// ---------------------------------------------------------------- status (signed in, access not open yet)
const STATE_LOOK: Record<Decision, { label: string; icon: React.ComponentProps<typeof Ionicons>['name'] }> = {
  pending: { label: 'Pending', icon: 'time-outline' },
  approved: { label: 'Approved', icon: 'checkmark-circle' },
  rejected: { label: 'Not approved', icon: 'close-circle' },
};

export function StatusPage({ email, name, status, refreshing, onRefresh, onSignOut, error }: {
  email: string; name: string; status: AccessStatus | null; refreshing: boolean; onRefresh: () => void; onSignOut: () => void; error: string;
}) {
  const { p, s } = useS();
  const who = name || firstName(email);
  const colour = (state: Decision) => state === 'approved' ? p.good : state === 'rejected' ? p.bad : p.warn;
  const steps = status ? approvalSteps(status) : [];
  const waitingOnPayment = !!status && status.login_status === 'approved' && status.payment_status !== 'approved';
  return (
    <ScrollView contentContainerStyle={s.loginScroll} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={p.lens} />}>
      <Reveal>
        <Brand />
        <Text style={s.loginHeadline}>{who ? `Hello, ${who}.` : 'Hello.'}</Text>
        <Text style={[s.dim, { marginBottom: 18 }]}>
          {status && isRejected(status) ? 'There is a problem with your application. Message us and we will help.'
            : waitingOnPayment ? 'Your account is approved. One step left before your cameras appear here.'
            : 'Thanks for applying. Here is where your application stands.'}
        </Text>
        {error ? <Text style={[s.dim, { color: p.bad, marginBottom: 10 }]}>{error}</Text> : null}
      </Reveal>

      <Frost style={[s.card, { gap: 18 }]}>
        <Text style={s.label}>YOUR APPLICATION</Text>
        {!status ? <ActivityIndicator color={p.lens} /> : steps.map((step) => (
          <View key={step.title} style={{ flexDirection: 'row', gap: 14, alignItems: 'flex-start' }}>
            <Ionicons name={STATE_LOOK[step.state].icon} size={30} color={colour(step.state)} />
            <View style={{ flex: 1 }}>
              <View style={s.rowBetween}>
                <Text style={s.title}>{step.title}</Text>
                <Text style={[s.chip, { color: colour(step.state), backgroundColor: p.field }]}>{STATE_LOOK[step.state].label.toUpperCase()}</Text>
              </View>
              <Text style={s.muted}>{step.note}</Text>
            </View>
          </View>
        ))}
        <Text style={s.muted}>Pull down to check again. This page also refreshes by itself.</Text>
      </Frost>

      <Text style={s.section}>{waitingOnPayment ? 'Arrange payment' : 'Need help?'}</Text>
      <View style={{ marginTop: 10 }}>
        <Contact topic={`Hello CampusGuard, I applied with ${email}. ${waitingOnPayment ? "I'd like to agree my plan and arrange payment." : 'Could you tell me where my application stands?'}`} />
      </View>

      <Text style={s.section}>What you will get</Text>
      <Frost style={[s.card, { gap: 14, marginTop: 10 }]}>
        {FEATURES.slice(0, 4).map((f) => (
          <View key={f.title} style={{ flexDirection: 'row', gap: 14, alignItems: 'flex-start' }}>
            <View style={s.setIcon}><Ionicons name={f.icon} size={22} color={p.text} /></View>
            <View style={{ flex: 1 }}><Text style={s.title}>{f.title}</Text><Text style={s.muted}>{f.text}</Text></View>
          </View>
        ))}
        <Text style={s.muted}>Once both approvals are done this page becomes your live view: the status of your computers and cameras, alerts and incidents.</Text>
      </Frost>

      <Press style={[s.button, s.buttonGhost, { marginTop: 24 }]} onPress={onSignOut}><Text style={[s.buttonText, s.buttonGhostText]}>Sign out</Text></Press>
      <Text style={[s.muted, { textAlign: 'center', marginTop: 14 }]}>Signed in as {email}</Text>
    </ScrollView>
  );
}
