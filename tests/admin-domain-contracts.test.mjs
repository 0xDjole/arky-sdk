import { marketSeller } from "./helpers/arky-fixtures.mjs";
import assert from 'node:assert/strict';
import test from 'node:test';
import { createArky } from '../dist/index.js';
import { ids, userRecord } from './helpers/arky-fixtures.mjs';
import { MemoryStorage, QueuedLockManager } from './helpers/durable-request-fixtures.mjs';

const SPACE_ID = 'a4219f3b-50b1-4a78-902b-d7264ae027a9';
const SESSION_ID = '5d0c8a3e-7b21-4f64-9a1e-3c2b8d7e6f50';
const OTHER_SESSION_ID = '0b8e4d27-5f13-4a69-9c2e-7d1a6f3b8e40';
const IDENTITY_ID = '0f4c7a29-5e13-4d86-b2a7-6c9e1f3d5b80';

function issued(now, issuedCount, id = SESSION_ID) {
  return {
    id, identity_id: IDENTITY_ID, access_token: `access-${issuedCount}`, refresh_token: `refresh-${issuedCount}`,
    access_expires_at: now + 60000, refresh_expires_at: now + 120000, authenticated_at: now,
    created_at: now, updated_at: now,
  };
}

test('removed Space feature APIs are absent and Space code login names its Space explicitly', async (t) => {
  const calls = [];
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  const now = Date.now();
  globalThis.fetch = async (url, init) => {
    const path = new URL(url).pathname;
    calls.push({ path, method: init.method, body: JSON.parse(init.body) });
    if (path.endsWith('/code')) return Response.json({ session_id: SESSION_ID, code_expires_at: now + 60000 });
    if (path === '/v1/identities/me') return Response.json({ message: 'Not found', status_code: 404 }, { status: 404 });
    return Response.json({ type: 'signed_in', token: issued(now, 1) });
  };
  const admin = createArky({ apiUrl: 'https://api.example.test' });
  for (const removed of ['adminDomain', 'branding', 'commerce', 'userWorkspace', 'marketZone', 'marketPaymentOption', 'paymentTerms']) {
    assert.equal(removed in admin.space, false, removed);
  }
  const pending = await admin.auth.requestCode({ space_id: SPACE_ID, session_id: SESSION_ID, channel: { type: 'email', email: 'invited@example.test', language: 'en' }, sms_only: false });
  const session = await admin.auth.verify({ space_id: SPACE_ID, session_id: pending.session_id, code: '123456' });
  assert.equal(session.type, 'signed_in');
  assert.deepEqual(admin.session, { type: 'signed_in', id: SESSION_ID, identity_id: IDENTITY_ID, identity: null, signed_in_with: { type: 'email', email: 'invited@example.test' } });
  assert.deepEqual(calls.filter((call) => call.path !== '/v1/identities/me'), [
    { path: `/v1/spaces/${SPACE_ID}/auth/code`, method: 'POST', body: { session_id: SESSION_ID, channel: { type: 'email', email: 'invited@example.test', language: 'en' }, sms_only: false } },
    { path: `/v1/spaces/${SPACE_ID}/auth/verify`, method: 'POST', body: { session_id: SESSION_ID, code: '123456' } },
  ]);
  for (const spaceId of ['', 'space/one', SPACE_ID.toUpperCase()]) {
    await assert.rejects(() => admin.auth.requestCode({ space_id: spaceId, session_id: SESSION_ID, channel: { type: 'email', email: 'invited@example.test', language: 'en' }, sms_only: false }), TypeError);
  }
  assert.equal(calls.filter((call) => call.path !== '/v1/identities/me').length, 2);
});

test('retained Sessions keep their exact credentials through refresh and a malformed record reads as signed out', async (t) => {
  const storage = new MemoryStorage();
  for (const [key, value] of [['window', new EventTarget()], ['localStorage', storage], ['navigator', { locks: new QueuedLockManager() }]]) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => descriptor ? Object.defineProperty(globalThis, key, descriptor) : delete globalThis[key]);
  }
  window.localStorage = storage;
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  const now = Date.now();
  const requests = [];
  let issuedCount = 0;
  let sessionId = SESSION_ID;
  globalThis.fetch = async (url, init) => {
    const pathname = new URL(url).pathname;
    if (pathname === '/v1/identities/me') return Response.json({ message: 'Not found', status_code: 404 }, { status: 404 });
    requests.push({ url: new URL(url), body: JSON.parse(init.body) });
    issuedCount += 1;
    const token = issued(now, issuedCount, sessionId);
    return Response.json(pathname.endsWith('/verify') ? { type: 'signed_in', token } : token);
  };
  const storageKey = `arky_identity_session:v10:${encodeURIComponent('https://api.example.test')}:unbound:auto`;
  const admin = createArky({ apiUrl: 'https://api.example.test' });
  await admin.auth.verify({ space_id: SPACE_ID, session_id: SESSION_ID, code: '123456' });
  assert.deepEqual(admin.session, { type: 'signed_in', id: SESSION_ID, identity_id: IDENTITY_ID, identity: null, signed_in_with: { type: 'email', email: '' } });
  assert.deepEqual(JSON.parse(storage.getItem(storageKey)), {
    version: 10,
    session: {
      type: 'signed_in',
      token: issued(now, 1, SESSION_ID),
      signed_in_with: { type: 'email', email: '' },
      identity: null,
    },
  });
  const rotated = await admin.auth.refresh({ refresh_token: 'refresh-1' });
  assert.equal(rotated.access_token, 'access-2');
  assert.deepEqual(requests.map(({ url }) => url.pathname), [`/v1/spaces/${SPACE_ID}/auth/verify`, '/v1/auth/refresh']);
  assert.deepEqual(requests[1].body, { refresh_token: 'refresh-1' });
  const stored = JSON.parse(storage.getItem(storageKey));
  assert.equal(stored.session.token.id, SESSION_ID);
  assert.equal(stored.session.token.access_token, 'access-2');
  assert.equal(stored.session.token.refresh_token, 'refresh-2');
  sessionId = OTHER_SESSION_ID;
  await assert.rejects(admin.auth.refresh({ refresh_token: 'refresh-2' }), { name: 'ArkyError', code: 'answer_mismatch' });
  assert.equal(JSON.parse(storage.getItem(storageKey)).session.token.access_token, 'access-2');
  await assert.rejects(admin.auth.refresh({ refresh_token: 'refresh-unknown' }), /session changed/);
  delete stored.session.token.refresh_token;
  storage.setItem(storageKey, JSON.stringify(stored));
  assert.equal(admin.isAuthenticated, false);
  assert.equal(admin.session, null);
});

test('rejected member refresh clears retained credentials and notifies consumers while temporary failures remain retryable', async (t) => {
  const storage = new MemoryStorage();
  const browser = Object.assign(new EventTarget(), { localStorage: storage });
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: browser });
  t.after(() => descriptor ? Object.defineProperty(globalThis, 'window', descriptor) : delete globalThis.window);
  const navigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { locks: new QueuedLockManager() } });
  t.after(() => navigatorDescriptor ? Object.defineProperty(globalThis, 'navigator', navigatorDescriptor) : delete globalThis.navigator);
  const storageKey = `arky_identity_session:v10:${encodeURIComponent('https://api.example.test')}:unbound:auto`;
  const retained = JSON.stringify({
    version: 10,
    session: {
      type: 'signed_in',
      token: { ...issued(1, 1), access_token: 'expired-access', refresh_token: 'rejected-refresh' },
      signed_in_with: { type: 'email', email: 'operator@example.test' },
      identity: null,
    },
  });
  const calls = [];
  let status;
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const path = new URL(url).pathname;
    calls.push({ path, body: init.body ? JSON.parse(init.body) : null });
    if (path !== '/v1/auth/refresh') {
      return Response.json({ message: 'Expired', status_code: 401, error: 'GENERAL.UNAUTHENTICATED' }, { status: 401 });
    }
    if (status === 'network') throw new TypeError('Network unavailable');
    return Response.json({
      message: 'Refresh refused', status_code: status,
      error: status === 403 ? 'GENERAL.UNAUTHORIZED' : 'GENERAL.UNAUTHENTICATED',
    }, { status });
  });
  for (status of [401, 403, 429, 503, 'network']) {
    storage.setItem(storageKey, retained);
    const admin = createArky({ apiUrl: 'https://api.example.test' });
    const events = [];
    const unsubscribe = admin.onAuthStateChanged(session => events.push(session));
    await assert.rejects(admin.space.get({ id: SPACE_ID }));
    await Promise.resolve();
    const rejected = status === 401 || status === 403;
    assert.equal(storage.getItem(storageKey), rejected ? null : retained, String(status));
    assert.equal(admin.isAuthenticated, !rejected, String(status));
    assert.equal(events.some(session => session === null), rejected, String(status));
    unsubscribe();
  }
  assert.deepEqual(calls.map(call => call.path === '/v1/auth/refresh'), Array(5).fill([false, true]).flat());
  assert.deepEqual(calls.filter(call => call.path === '/v1/auth/refresh'), Array(5).fill({ path: '/v1/auth/refresh', body: { refresh_token: 'rejected-refresh' } }));
});

test('a 401 or 403 that Arky did not send keeps the retained member session for a later refresh', async (t) => {
  const storage = new MemoryStorage();
  const browser = Object.assign(new EventTarget(), { localStorage: storage });
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: browser });
  t.after(() => descriptor ? Object.defineProperty(globalThis, 'window', descriptor) : delete globalThis.window);
  const navigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { locks: new QueuedLockManager() } });
  t.after(() => navigatorDescriptor ? Object.defineProperty(globalThis, 'navigator', navigatorDescriptor) : delete globalThis.navigator);
  const storageKey = `arky_identity_session:v10:${encodeURIComponent('https://api.example.test')}:unbound:auto`;
  const retained = JSON.stringify({
    version: 10,
    session: {
      type: 'signed_in',
      token: { ...issued(1, 1), access_token: 'expired-access', refresh_token: 'kept-refresh' },
      signed_in_with: { type: 'email', email: 'operator@example.test' },
      identity: null,
    },
  });
  const answers = [
    () => new Response('Forbidden', { status: 403, headers: { 'content-type': 'text/plain' } }),
    () => new Response('<html><title>Attention Required!</title></html>', { status: 403, headers: { 'content-type': 'text/html' } }),
    () => Response.json({ title: 'Error 1020: Access denied', status: 403 }, { status: 403 }),
    () => new Response(null, { status: 401 }),
  ];
  const calls = [];
  let answer;
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const path = new URL(url).pathname;
    calls.push({ path, body: init.body ? JSON.parse(init.body) : null });
    if (path !== '/v1/auth/refresh') {
      return Response.json({ message: 'Expired', status_code: 401, error: 'GENERAL.UNAUTHENTICATED' }, { status: 401 });
    }
    return answer();
  });
  for (answer of answers) {
    storage.setItem(storageKey, retained);
    const admin = createArky({ apiUrl: 'https://api.example.test' });
    const events = [];
    const unsubscribe = admin.onAuthStateChanged(session => events.push(session));
    await assert.rejects(admin.space.get({ id: SPACE_ID }), { name: 'ArkyError', code: 'refresh_failed' });
    await Promise.resolve();
    assert.equal(storage.getItem(storageKey), retained);
    assert.equal(admin.isAuthenticated, true);
    assert.equal(events.some(session => session === null), false);
    unsubscribe();
  }
  assert.deepEqual(calls.map(call => call.path === '/v1/auth/refresh'), Array(answers.length).fill([false, true]).flat());
  assert.deepEqual(calls.filter(call => call.path === '/v1/auth/refresh'), Array(answers.length).fill({ path: '/v1/auth/refresh', body: { refresh_token: 'kept-refresh' } }));
});

test('a rejected refresh cannot clear a different member login completed while it was pending', async (t) => {
  let refuseRefresh;
  const requested = new Promise(resolve => { refuseRefresh = resolve; });
  let refreshStarted;
  const started = new Promise(resolve => { refreshStarted = resolve; });
  const now = Date.now();
  let verifies = 0;
  t.mock.method(globalThis, 'fetch', async (url) => {
    if (new URL(url).pathname === '/v1/auth/refresh') {
      refreshStarted();
      return requested;
    }
    verifies += 1;
    return Response.json({ type: 'signed_in', token: issued(now, verifies, verifies === 1 ? SESSION_ID : OTHER_SESSION_ID) });
  });
  const admin = createArky({ apiUrl: 'https://api.refresh-race.test' });
  await admin.auth.verify({ space_id: SPACE_ID, session_id: SESSION_ID, code: '123456' });
  const refresh = assert.rejects(admin.auth.refresh({ refresh_token: 'refresh-1' }));
  await started;
  await admin.auth.verify({ space_id: SPACE_ID, session_id: OTHER_SESSION_ID, code: '654321' });
  refuseRefresh(Response.json({ message: 'Unauthorized', error: 'GENERAL.UNAUTHORIZED', status_code: 403 }, { status: 403 }));
  await refresh;
  assert.equal(admin.session.id, OTHER_SESSION_ID);
  assert.equal(admin.isAuthenticated, true);
});

test('a refused member token keeps the native snake_case failure without refresh or mutation replay', async (t) => {
  const requests = [];
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  const response = {
    message: 'Member token is revoked',
    error: 'GENERAL.UNAUTHENTICATED',
    status_code: 401,
    validation_errors: [],
  };
  globalThis.fetch = async (url, init) => {
    requests.push({
      path: new URL(url).pathname,
      method: init.method,
      authorization: init.headers.Authorization,
      body: init.body === undefined ? null : JSON.parse(init.body),
    });
    return Response.json(response, { status: 401, headers: { 'x-request-id': 'native-auth-rejection' } });
  };
  const token = `arky_api_${'r'.repeat(42)}A`;
  const admin = createArky({ apiUrl: 'https://api.example.test', apiToken: token });
  const payload = {
    id: SPACE_ID,
    type: { type: 'standard', network_space_id: ids.network, owner: { type: 'caller' }, network_access_ids: [ids.access], initial_plan: { access_offering_id: ids.accessOffering, access_plan_id: ids.plan } },
    key: 'member-authorized',
    market: { id: ids.market, key: 'bih', currency: 'bam', tax_mode: 'inclusive', seller: marketSeller() },
    sales_channel: { id: ids.channel, key: 'web' },
  };
  for (const operation of [
    () => admin.me.getMe({}),
    () => admin.space.create(payload),
  ]) {
    await assert.rejects(operation, (error) => {
      assert.equal(error.message, response.message);
      assert.equal(error.statusCode, 401);
      assert.equal(error.code, 'GENERAL.UNAUTHENTICATED');
      assert.equal('requestId' in error, false);
      assert.deepEqual(error.validationErrors, []);
      assert.deepEqual(error.response, response);
      return true;
    });
  }
  assert.deepEqual(requests, [
    { path: '/v1/identities/me', method: 'GET', authorization: `Bearer ${token}`, body: null },
    { path: '/v1/spaces', method: 'POST', authorization: `Bearer ${token}`, body: payload },
  ]);
  await assert.rejects(async () => admin.space.create({ ...payload, id: 'space-one' }), TypeError);
  assert.equal(requests.length, 2);
});


test('a restored member bearer reaches protected requests and follows caller-owned credential renewal', async (t) => {
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  const now = Date.now();
  let credentials = issued(now, 1);
  const calls = [];
  const rejected = [];
  const expired = { error: 'INVALID_TOKEN', message: 'Member session expired', status_code: 401, validation_errors: [] };
  globalThis.fetch = async (url, init) => {
    const headers = new Headers(init.headers);
    calls.push({ path: new URL(url).pathname, authorization: headers.get('authorization') });
    if (headers.get('authorization') === 'Bearer access-1') return Response.json(expired, { status: 401 });
    return Response.json({ id: 'member', email: 'staff@example.test' });
  };
  const admin = createArky({
    apiUrl: 'https://api.example.test',
    forcedHeaders: () => ({ Authorization: `Bearer ${credentials.access_token}` }),
    onUnauthorized: (context) => { rejected.push(context); return false; },
  });
  await assert.rejects(admin.me.getMe(), { statusCode: 401 });
  assert.deepEqual(rejected, [{
    hadAuthorization: true,
    authorizationToken: 'access-1',
    path: '/v1/identities/me',
    response: { status: 401, data: expired },
  }]);
  credentials = issued(now, 2);
  await admin.me.getMe({ headers: { authorization: 'Bearer caller-override' } });
  assert.deepEqual(calls, [
    { path: '/v1/identities/me', authorization: 'Bearer access-1' },
    { path: '/v1/identities/me', authorization: 'Bearer access-2' },
  ]);
});

function storedAdminBrowser(t, value) {
  const storage = new MemoryStorage();
  const browser = Object.assign(new EventTarget(), { localStorage: storage });
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: browser });
  t.after(() => descriptor ? Object.defineProperty(globalThis, 'window', descriptor) : delete globalThis.window);
  const navigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { locks: new QueuedLockManager() } });
  t.after(() => navigatorDescriptor ? Object.defineProperty(globalThis, 'navigator', navigatorDescriptor) : delete globalThis.navigator);
  storage.setItem(`arky_identity_session:v10:${encodeURIComponent('https://api.example.test')}:unbound:auto`, JSON.stringify(value));
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push({ path: new URL(url).pathname, method: init.method, authorization: new Headers(init.headers).get('authorization') });
    return Response.json({ id: SPACE_ID });
  });
  return calls;
}

test('a device clock far ahead sends each Admin call once, without refreshing first', async (t) => {
  const realNow = Date.now();
  t.mock.method(Date, 'now', () => realNow + 31_536_000_000);
  const calls = storedAdminBrowser(t, {
    version: 10,
    session: {
      type: 'signed_in',
      token: { ...issued(1, 1), access_token: 'held-access', refresh_token: 'held-refresh' },
      signed_in_with: { type: 'email', email: 'operator@example.test' },
      identity: null,
    },
  });
  const admin = createArky({ apiUrl: 'https://api.example.test' });
  assert.equal(admin.isAuthenticated, true);
  await admin.space.get({ id: SPACE_ID });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].method, 'GET');
  assert.equal(calls[0].authorization, 'Bearer held-access');
  assert.equal(calls.some(call => call.path === '/v1/auth/refresh'), false);
});

test('a stored session with any other field is no session', async (t) => {
  const calls = storedAdminBrowser(t, {
    version: 10,
    session: {
      type: 'signed_in',
      token: { id: SESSION_ID, identity_id: IDENTITY_ID, access_token: 'held-access', refresh_token: 'held-refresh', access_expires_at: Date.now() + 60_000 },
      signed_in_with: { type: 'email', email: 'operator@example.test' },
    },
  });
  const admin = createArky({ apiUrl: 'https://api.example.test' });
  assert.equal(admin.isAuthenticated, false);
  assert.equal(admin.session, null);
  await admin.space.get({ id: SPACE_ID });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].authorization, null);
  assert.equal(calls.some(call => call.path === '/v1/auth/refresh'), false);
});

function adminBrowser(t, storage) {
  const browser = Object.assign(new EventTarget(), { localStorage: storage });
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: browser });
  t.after(() => descriptor ? Object.defineProperty(globalThis, 'window', descriptor) : delete globalThis.window);
  const navigatorDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { locks: new QueuedLockManager() } });
  t.after(() => navigatorDescriptor ? Object.defineProperty(globalThis, 'navigator', navigatorDescriptor) : delete globalThis.navigator);
}

const sessionStorageKey = `arky_identity_session:v10:${encodeURIComponent('https://api.example.test')}:unbound:auto`;
const retainedAdminSession = JSON.stringify({
  version: 10,
  session: {
    type: 'signed_in',
    token: { ...issued(1, 1), access_token: 'expired-access', refresh_token: 'kept-refresh' },
    signed_in_with: { type: 'email', email: 'operator@example.test' },
    identity: null,
  },
});

test('a 401 that Arky did not send on a request never rotates the member session', async (t) => {
  const storage = new MemoryStorage();
  adminBrowser(t, storage);
  storage.setItem(sessionStorageKey, retainedAdminSession);
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url) => {
    calls.push(new URL(url).pathname);
    return new Response('<html><title>401 Authorization Required</title></html>', { status: 401, headers: { 'content-type': 'text/html' } });
  });
  const admin = createArky({ apiUrl: 'https://api.example.test' });
  await assert.rejects(admin.space.get({ id: SPACE_ID }), (error) => error.name === 'ParseError' && error.statusCode === 401 && error.code === 'unreadable_answer');
  assert.deepEqual(calls, [`/v1/spaces/${SPACE_ID}`]);
  assert.equal(storage.getItem(sessionStorageKey), retainedAdminSession);
});

test('a refresh answered without readable JSON fails with unreadable_answer and keeps the member session', async (t) => {
  const storage = new MemoryStorage();
  adminBrowser(t, storage);
  storage.setItem(sessionStorageKey, retainedAdminSession);
  t.mock.method(globalThis, 'fetch', async (url) => {
    if (new URL(url).pathname === '/v1/auth/refresh') return new Response('<html>Signed in</html>', { status: 200, headers: { 'content-type': 'text/html' } });
    return Response.json({ message: 'Expired', status_code: 401, error: 'GENERAL.UNAUTHENTICATED' }, { status: 401 });
  });
  const admin = createArky({ apiUrl: 'https://api.example.test' });
  await assert.rejects(admin.space.get({ id: SPACE_ID }), (error) => error.name === 'ParseError' && error.code === 'unreadable_answer');
  assert.equal(storage.getItem(sessionStorageKey), retainedAdminSession);
  assert.equal(admin.isAuthenticated, true);
});

test('an API address with trailing slashes sends each call to its exact path', async (t) => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url) => {
    calls.push(String(url));
    return Response.json({ id: SPACE_ID });
  });
  const admin = createArky({ apiUrl: 'https://api.example.test//', apiToken: 'arky_api_ttttttttttttttttttttttttttttttttttttttttttA' });
  await admin.space.get({ id: SPACE_ID });
  assert.deepEqual(calls, [`https://api.example.test/v1/spaces/${SPACE_ID}`]);
});

test('a browser without Web Locks falls back to the in-process queue and refreshes once for concurrent 401s', async (t) => {
  const storage = new MemoryStorage();
  const browser = Object.assign(new EventTarget(), { localStorage: storage });
  for (const [key, value] of [['window', browser], ['document', {}], ['navigator', {}]]) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => descriptor ? Object.defineProperty(globalThis, key, descriptor) : delete globalThis[key]);
  }
  storage.setItem(sessionStorageKey, retainedAdminSession);
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init = {}) => {
    const path = new URL(url).pathname;
    const authorization = new Headers(init.headers).get('authorization');
    calls.push({ path, authorization });
    if (path === '/v1/auth/refresh') return Response.json(issued(Date.now(), 2));
    if (authorization === 'Bearer access-2') return Response.json({ id: SPACE_ID });
    return Response.json({ message: 'Expired', status_code: 401, error: 'GENERAL.UNAUTHENTICATED' }, { status: 401 });
  });
  const admin = createArky({ apiUrl: 'https://api.example.test' });
  const [first, second] = await Promise.all([admin.space.get({ id: SPACE_ID }), admin.space.get({ id: SPACE_ID })]);
  assert.deepEqual(first, { id: SPACE_ID });
  assert.deepEqual(second, { id: SPACE_ID });
  assert.equal(calls.filter((call) => call.path === '/v1/auth/refresh').length, 1);
  assert.equal(admin.getAccessToken(), 'access-2');
});

test('an Arky client on a phone, with neither Web Locks nor a document, keeps its sign-in in memory and refreshes it once for calls refused together', async (t) => {
  for (const [key, value] of [['window', globalThis], ['navigator', { product: 'ReactNative' }], ['localStorage', undefined]]) {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
    t.after(() => descriptor ? Object.defineProperty(globalThis, key, descriptor) : delete globalThis[key]);
  }
  const now = Date.now();
  const calls = [];
  let ended = false;
  const expired = () => Response.json({ message: 'Expired', status_code: 401, error: 'GENERAL.UNAUTHENTICATED' }, { status: 401 });
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const path = new URL(url).pathname;
    const authorization = new Headers(init.headers).get('authorization');
    calls.push({ path, authorization });
    if (path === '/v1/identities/me') return Response.json(userRecord(IDENTITY_ID));
    if (path.endsWith('/code')) return Response.json({ session_id: SESSION_ID, code_expires_at: now + 60000 });
    if (path.endsWith('/verify')) return Response.json({ type: 'signed_in', token: issued(now, 1) });
    if (path === '/v1/auth/refresh') return ended ? expired() : Response.json(issued(now, 2));
    if (authorization === 'Bearer access-2' && !ended) return Response.json({ id: SPACE_ID });
    return expired();
  });
  const admin = createArky({ apiUrl: 'https://api.example.test' });
  const seen = [];
  admin.onAuthStateChanged((session) => seen.push(session));
  await admin.auth.requestCode({ space_id: SPACE_ID, session_id: SESSION_ID, channel: { type: 'email', email: 'doctor@example.test', language: 'bs' }, sms_only: false });
  await admin.auth.verify({ space_id: SPACE_ID, session_id: SESSION_ID, code: '123456' });
  await Promise.all([admin.space.get({ id: SPACE_ID }), admin.space.get({ id: SPACE_ID })]);
  assert.equal(calls.filter((call) => call.path === '/v1/auth/refresh').length, 1);
  assert.deepEqual(
    calls.filter((call) => call.path === `/v1/spaces/${SPACE_ID}`).map((call) => call.authorization).sort(),
    ['Bearer access-1', 'Bearer access-1', 'Bearer access-2', 'Bearer access-2'],
  );
  assert.equal(admin.getAccessToken(), 'access-2');
  assert.equal(admin.sessionStorageUnavailable, false);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.deepEqual(seen.at(-1), { type: 'signed_in', id: SESSION_ID, identity_id: IDENTITY_ID, identity: userRecord(IDENTITY_ID), signed_in_with: { type: 'email', email: 'doctor@example.test' } });
  ended = true;
  await assert.rejects(admin.space.get({ id: SPACE_ID }), (error) => error.name === 'ApiError' && error.statusCode === 401 && error.code === 'GENERAL.UNAUTHENTICATED');
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(admin.session, null);
  assert.equal(seen.at(-1), null);
});

test('getAccessToken answers the member token, the signed-in session access token, and null signed out', async (t) => {
  const original = globalThis.fetch;
  t.after(() => { globalThis.fetch = original; });
  const now = Date.now();
  globalThis.fetch = async (url) => {
    const path = new URL(url).pathname;
    if (path.endsWith('/code')) return Response.json({ session_id: SESSION_ID, code_expires_at: now + 60000 });
    return Response.json({ type: 'signed_in', token: issued(now, 1) });
  };
  const token = 'arky_api_ttttttttttttttttttttttttttttttttttttttttttA';
  assert.equal(createArky({ apiUrl: 'https://api.example.test', apiToken: token }).getAccessToken(), token);
  const admin = createArky({ apiUrl: 'https://api.example.test' });
  assert.equal(admin.getAccessToken(), null);
  const pending = await admin.auth.requestCode({ space_id: SPACE_ID, session_id: SESSION_ID, channel: { type: 'email', email: 'invited@example.test', language: 'en' }, sms_only: false });
  await admin.auth.verify({ space_id: SPACE_ID, session_id: pending.session_id, code: '123456' });
  assert.equal(admin.getAccessToken(), 'access-1');
});

test('the signed-in member picks its alert phone with a PUT on its own identity and clears it with null', async (t) => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const body = JSON.parse(init.body);
    calls.push([init.method, new URL(url).pathname, body]);
    return Response.json({ id: ids.user, channels: [{ type: 'phone', number: '+38761111111', language: 'bs', since: 1, last_used_at: 1, alerts: body.number !== null }], updated_at: 3 });
  });
  const admin = createArky({ apiUrl: 'https://api.example.test', apiToken: 'arky_api_ttttttttttttttttttttttttttttttttttttttttttA' });
  const picked = await admin.me.setAlertPhone({ number: '+38761111111', expected_updated_at: 2 });
  assert.equal(picked.channels[0].alerts, true);
  const cleared = await admin.me.setAlertPhone({ number: null, expected_updated_at: 3 });
  assert.equal(cleared.channels[0].alerts, false);
  assert.deepEqual(calls, [
    ['PUT', '/v1/identities/me/alert-phone', { number: '+38761111111', expected_updated_at: 2 }],
    ['PUT', '/v1/identities/me/alert-phone', { number: null, expected_updated_at: 3 }],
  ]);
});

test('a signed-in identity exports its own data section by section with GET on /me/export', async (t) => {
  const calls = [];
  const exported = { section: 'orders', items: [], cursor: 'next_page', exported_at: 1_900_000_000_000 };
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push([init.method, new URL(url).pathname, new URL(url).search]);
    return Response.json(exported);
  });
  const admin = createArky({ apiUrl: 'https://api.example.test', apiToken: 'arky_api_ttttttttttttttttttttttttttttttttttttttttttA' });
  assert.deepEqual(await admin.me.export({ section: 'orders', limit: 50, cursor: 'cur_0' }), exported);
  assert.deepEqual(calls, [['GET', '/v1/identities/me/export', '?section=orders&limit=50&cursor=cur_0']]);
});
