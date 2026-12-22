// Copyright (c) 2026 CampusGuard. All rights reserved. Proprietary and confidential; see LICENSE.
import { AppState } from 'react-native';
import { createClient } from '@supabase/supabase-js';
import { API_BASE, SUPABASE_KEY, SUPABASE_URL } from './config';
import { secureStorage } from './storage';
import type { Profile, SyncData } from './types';
import { PRIVACY_NOTICE_VERSION, type AccessStatus, type ApplicationForm } from './access';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { storage: secureStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
});

// Refresh the sign-in only while the app is on screen.
AppState.addEventListener('change', (state) => {
  if (state === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});

export class ApiError extends Error {
  constructor(message: string, public status: number) { super(message); }
}

async function call(path: string, init: RequestInit = {}): Promise<any> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new ApiError('Sign in first.', 401);
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: { ...(init.headers ?? {}), Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    });
  } catch {
    throw new ApiError('No connection. Check your internet and try again.', 0);
  }
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(typeof body?.error === 'string' ? body.error : 'Something went wrong.', response.status);
  return body;
}

export const fetchSyncData = (): Promise<SyncData> => call('/api/sync-data');

export const registerPushToken = (token: string, platform: string) =>
  call('/api/push-register', { method: 'POST', body: JSON.stringify({ token, platform }) });

export const unregisterPushToken = (token: string) =>
  call('/api/push-register', { method: 'DELETE', body: JSON.stringify({ token }) });

export const sendTestAlert = (): Promise<{ ok: boolean; sent: number }> => call('/api/push-test', { method: 'POST', body: '{}' });

export const fetchProfile = (): Promise<Profile> => call('/api/profile');

export const saveProfile = (details: Pick<Profile, 'full_name' | 'school_name' | 'phone' | 'alert_phones'>): Promise<Profile> =>
  call('/api/profile', { method: 'PUT', body: JSON.stringify(details) });

/** Both approvals for the signed-in account. 403 with `missing` means no application exists for it. */
export async function fetchAccessStatus(): Promise<AccessStatus> {
  try {
    return await call('/api/access-status');
  } catch (failure) {
    // The server answers 403 with the status body when the application is missing; treat that as "no access".
    if (failure instanceof ApiError && failure.status === 403) return { login_status: 'pending', payment_status: 'pending', access_granted: false, status: 'missing' };
    throw failure;
  }
}

/** Public: nobody is signed in yet. Creates the account and the application (the same endpoint the website uses). */
export async function submitApplication(form: ApplicationForm): Promise<void> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}/api/access-applications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: form.name.trim(), email: form.email.trim(), organisation: form.organisation.trim(), role: form.role,
        purpose: form.purpose.trim(), password: form.password, website: '',
        privacy_consent: form.consent, privacy_notice_version: PRIVACY_NOTICE_VERSION,
      }),
    });
  } catch {
    throw new ApiError('No connection. Check your internet and try again.', 0);
  }
  if (response.ok) return;
  const body = await response.json().catch(() => ({}));
  throw new ApiError(typeof body?.error === 'string' ? body.error : 'We could not submit your application. Please try again.', response.status);
}
