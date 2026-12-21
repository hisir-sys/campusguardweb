// Copyright (c) 2026 CampusGuard. All rights reserved. Proprietary and confidential; see LICENSE.
// Who may see what. No React Native imports here, so the plain logic can be tested with Node.
// The server is the only thing that really decides (every data endpoint re-checks both approvals);
// this only picks which screen to show.

export type Decision = 'pending' | 'approved' | 'rejected';
export type AccessStatus = { login_status: Decision; payment_status: Decision; access_granted: boolean; status?: string };

export const ROLES = [
  'School / campus leadership', 'IT / security team', 'Facilities / operations',
  'Research / evaluation', 'Individual / personal use', 'Other',
] as const;
export const PRIVACY_NOTICE_VERSION = '2026-11-15';

/** Full access needs BOTH approvals. Anything unexpected means "not yet". */
export function hasFullAccess(status: AccessStatus | null | undefined): boolean {
  return !!status && status.access_granted === true && status.login_status === 'approved' && status.payment_status === 'approved';
}

export function isRejected(status: AccessStatus): boolean {
  return status.login_status === 'rejected' || status.payment_status === 'rejected';
}

export type Step = { title: string; state: Decision; note: string };

/** The two things the owner approves, in the order a customer meets them. */
export function approvalSteps(status: AccessStatus): Step[] {
  const review: Record<Decision, string> = {
    pending: 'We are reviewing your application. This usually takes a short while.',
    approved: 'Your account is approved.',
    rejected: 'We could not approve this application. Message us if you think this is a mistake.',
  };
  const payment: Record<Decision, string> = {
    pending: status.login_status === 'approved'
      ? 'Message us to agree your plan and arrange payment. Full access opens once payment is confirmed.'
      : 'Payment is arranged after your account is approved.',
    approved: 'Payment confirmed.',
    rejected: 'We could not confirm payment. Message us and we will sort it out.',
  };
  return [
    { title: 'Account review', state: status.login_status, note: review[status.login_status] },
    { title: 'Payment', state: status.payment_status, note: payment[status.payment_status] },
  ];
}

export type ApplicationForm = { name: string; email: string; organisation: string; role: string; purpose: string; password: string; consent: boolean };

/** Same rules the server enforces, so mistakes are caught before the request. Returns a message or ''. */
export function applicationProblem(form: ApplicationForm): string {
  if (!form.name.trim() || !form.email.trim() || !form.organisation.trim() || !form.role) return 'Please fill in your name, email, organisation and role.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return 'Please enter a valid email address.';
  if (!(ROLES as readonly string[]).includes(form.role)) return 'Please choose a valid role.';
  if (form.password.length < 12 || form.password.length > 72) return 'Please choose a password between 12 and 72 characters.';
  if (!form.consent) return 'Please agree to the Privacy Policy so we can process your application.';
  return '';
}
