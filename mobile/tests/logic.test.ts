import { test } from 'node:test';
import assert from 'node:assert/strict';
import { serverHealth, totals } from '../src/status.ts';
import { timeAgo } from '../src/theme.ts';

const NOW = Date.parse('2026-11-19T10:00:00Z');
const at = (minutesAgo: number) => new Date(NOW - minutesAgo * 60000).toISOString();
const server = (over: object) => ({ server_id: 'a', server_name: 'A', app_version: null, cameras_total: 10,
  cameras_ai_enabled: 10, cameras_online: 10, open_incidents: 0, last_seen: at(1), ...over });

test('server health', () => {
  assert.equal(serverHealth(server({}), NOW), 'online');
  assert.equal(serverHealth(server({ cameras_online: 7 }), NOW), 'degraded');
  assert.equal(serverHealth(server({ last_seen: at(30) }), NOW), 'offline');
  assert.equal(serverHealth(server({ cameras_online: null }), NOW), 'online');
});

test('totals skip silent servers', () => {
  const t = totals([server({}), server({ server_id: 'b', last_seen: at(60), open_incidents: 2 })], NOW);
  assert.deepEqual([t.cameras, t.online, t.open, t.offlineServers], [20, 10, 2, 1]);
});

test('time ago', () => {
  assert.equal(timeAgo(at(0), NOW), 'just now');
  assert.equal(timeAgo(at(5), NOW), '5 min ago');
  assert.equal(timeAgo(at(180), NOW), '3 h ago');
  assert.equal(timeAgo(at(3000), NOW), '2 d ago');
});

import { freshIncidents, notificationFor } from '../src/alerts.ts';

const inc = (id: string, minutesAgo: number, over: object = {}) => ({ server_id: 'a', incident_id: id, camera_name: 'Gate',
  happened_at: at(minutesAgo), event: 'Fight', confidence: 0.9, severity: 'HIGH', status: 'NEW', has_footage: false, ...over }) as any;

test('first load never replays old alerts, later loads only report new fresh ones', () => {
  const seen = new Set<string>();
  assert.deepEqual(freshIncidents(seen, [inc('1', 2)], NOW), []);
  assert.equal(freshIncidents(seen, [inc('1', 2)], NOW).length, 0);
  const got = freshIncidents(seen, [inc('1', 2), inc('2', 1), inc('3', 60), inc('4', 1, { status: 'REVIEWED' })], NOW);
  assert.deepEqual(got.map((i) => i.incident_id), ['2']);
});

test('notification text', () => {
  assert.equal(notificationFor([]), null);
  assert.deepEqual(notificationFor([inc('1', 1)]), { title: 'Fight detected', body: 'Critical alert · Gate · 90% sure' });
  assert.equal(notificationFor([inc('1', 1, { severity: 'MEDIUM' }), inc('2', 1, { severity: 'CRITICAL', camera_name: 'Hall' })])?.body, 'Most serious: Danger · Hall · 90% sure');
});

import { isNewer, parseVersion, pickUpdate } from '../src/update.ts';

test('version compare', () => {
  assert.deepEqual(parseVersion('mobile-v1.3.0'), [1, 3, 0]);
  assert.equal(parseVersion('latest'), null);
  assert.ok(isNewer('1.3.0', '1.2.9') && isNewer('2.0.0', '1.99.99') && isNewer('1.10.0', '1.9.0'));
  assert.ok(!isNewer('1.2.0', '1.2.0') && !isNewer('1.1.0', '1.2.0') && !isNewer('x', '1.2.0'));
});

test('pick the newest release that has an apk', () => {
  const rel = (tag: string, apk = true, over: object = {}) => ({ tag_name: tag, body: 'n', assets: apk ? [{ name: 'a.apk', size: 72e6, browser_download_url: `https://x/${tag}.apk` }] : [], ...over });
  const got = pickUpdate([rel('mobile-v1.3.0'), rel('mobile-v1.4.0', false), rel('mobile-v1.2.0'), rel('mobile-v1.5.0', true, { draft: true }), rel('v9', true)], '1.2.0');
  assert.equal(got?.version, '1.3.0');
  assert.equal(got?.apkUrl, 'https://x/mobile-v1.3.0.apk');
  assert.equal(pickUpdate([rel('mobile-v1.2.0')], '1.2.0'), null);
});

import { alertsByBucket } from '../src/alerts.ts';
import { firstName, greeting } from '../src/theme.ts';

test('alerts per two-hour bucket', () => {
  const counts = alertsByBucket([inc('1', 10), inc('2', 30), inc('3', 130), inc('4', 60 * 30)], NOW);
  assert.equal(counts.length, 12);
  assert.deepEqual([counts[11], counts[10], counts[0]], [2, 1, 0]);
  assert.equal(counts.reduce((a, b) => a + b, 0), 3);
});

test('greeting and first name', () => {
  assert.deepEqual([greeting(2), greeting(9), greeting(14), greeting(20)], ['Good night', 'Good morning', 'Good afternoon', 'Good evening']);
  assert.equal(firstName('principal.sharma@bdmi.edu'), 'Principal');
  assert.equal(firstName('soham43@gmail.com'), 'Soham');
  assert.equal(firstName('a1@x.com'), '');
});

import { guardStatus, hotspots } from '../src/alerts.ts';
test('hotspots rank cameras by recent alerts', () => {
  const list = [inc('1', 10, { camera_name: 'Gate' }), inc('2', 20, { camera_name: 'Gate', severity: 'CRITICAL' }), inc('3', 30, { camera_name: 'Canteen' }), inc('4', 3000, { camera_name: 'Old' })] as any[];
  const top = hotspots(list, NOW);
  assert.deepEqual(top.map((t) => [t.camera, t.count]), [['Gate', 2], ['Canteen', 1]]);
  assert.equal(top[0].worst, 'CRITICAL');
});
test('guard status', () => {
  const ok = { servers: 1, cameras: 10, online: 10, offlineServers: 0 };
  assert.equal(guardStatus({ ...ok, servers: 0 }, [], NOW), 'unknown');
  assert.equal(guardStatus(ok, [], NOW), 'secure');
  assert.equal(guardStatus({ ...ok, online: 8 }, [], NOW), 'watch');
  assert.equal(guardStatus(ok, [inc('1', 5, { severity: 'HIGH', status: 'NEW' })] as any[], NOW), 'alert');
  assert.equal(guardStatus(ok, [inc('1', 500, { severity: 'HIGH', status: 'NEW' })] as any[], NOW), 'secure');
});

import { applicationProblem, approvalSteps, hasFullAccess, isRejected, ROLES } from '../src/access.ts';

test('full access needs both approvals and the server flag', () => {
  const ok = { login_status: 'approved', payment_status: 'approved', access_granted: true } as const;
  assert.equal(hasFullAccess(ok), true);
  assert.equal(hasFullAccess({ ...ok, payment_status: 'pending' }), false);
  assert.equal(hasFullAccess({ ...ok, login_status: 'pending' }), false);
  assert.equal(hasFullAccess({ ...ok, access_granted: false }), false);
  assert.equal(hasFullAccess(null), false);
});

test('approval steps explain what happens next', () => {
  const waiting = approvalSteps({ login_status: 'approved', payment_status: 'pending', access_granted: false });
  assert.deepEqual(waiting.map((x) => x.state), ['approved', 'pending']);
  assert.match(waiting[1].note, /arrange payment/);
  assert.match(approvalSteps({ login_status: 'pending', payment_status: 'pending', access_granted: false })[1].note, /after your account is approved/);
  assert.equal(isRejected({ login_status: 'approved', payment_status: 'rejected', access_granted: false }), true);
});

test('application form is checked like the server does', () => {
  const good = { name: 'A B', email: 'a@school.org', organisation: 'School', role: ROLES[0], purpose: '', password: 'x'.repeat(12), consent: true };
  assert.equal(applicationProblem(good), '');
  assert.match(applicationProblem({ ...good, password: 'short' }), /12 and 72/);
  assert.match(applicationProblem({ ...good, password: 'x'.repeat(73) }), /12 and 72/);
  assert.match(applicationProblem({ ...good, consent: false }), /Privacy Policy/);
  assert.match(applicationProblem({ ...good, email: 'nope' }), /valid email/);
  assert.match(applicationProblem({ ...good, role: '' }), /fill in/);
});
