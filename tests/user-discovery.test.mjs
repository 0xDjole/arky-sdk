import assert from 'node:assert/strict';
import test from 'node:test';
import { createAdmin } from '../dist/admin.js';

const TENANT_ID = '9c2e5b74-1f38-4a6d-8b05-3e7f0a9d6c12';
const RECORD_ID = '2b6d8f10-4c3e-4a57-9d21-7e5f3a1c8b64';
const FIRST_ID = '5a7c9e1b-3d2f-4b68-8a0c-6e4d2f8b1a37';
const SECOND_ID = '8e0a2c4f-6b1d-4e93-b7f5-1d3c5e7a9b20';

test('Identity discovery retains combined predicates, native ordering and empty-page continuation', async context => {
  const calls = [];
  context.mock.method(globalThis, 'fetch', async (url, init = {}) => {
    calls.push({ url: new URL(url), method: init.method, body: init.body });
    return new Response(JSON.stringify({ items: [], cursor: calls.length === 1 ? 'user:+/=' : null }),
      { headers: { 'content-type': 'application/json' } });
  });
  const api = createAdmin({ apiUrl: 'https://users.test', apiToken: 'arky_api_ttttttttttttttttttttttttttttttttttttttttttA' }).identities;
  const filters = { query: 'buyer', type: 'verified', has_cart: false, has_user_action: true,
    limit: 1, sort_field: 'updated_at', sort_direction: 'asc',
    filters: [{ type: 'text', key: 'size', values: ['large'] }, { type: 'absent', key: 'allergies' }],
    delegate_identity_id: SECOND_ID,
    record_ids: [RECORD_ID] };
  const first = await api.find({ tenant_id: TENANT_ID, ...filters });
  assert.deepEqual(first, { items: [], cursor: 'user:+/=' });
  assert.deepEqual(await api.find({ tenant_id: TENANT_ID, ...filters, cursor: first.cursor }), { items: [], cursor: null });
  assert.equal(calls[1].url.searchParams.get('cursor'), first.cursor);
  for (const call of calls) {
    assert.equal(call.url.pathname, `/v1/tenants/${TENANT_ID}/identities`);
    assert.equal(call.url.searchParams.has('tenant_id'), false);
    assert.equal(call.method, 'GET');
    assert.equal(call.body, undefined);
    for (const [key, value] of Object.entries(filters)) {
      if (Array.isArray(value)) assert.deepEqual(JSON.parse(call.url.searchParams.get(key)), value);
      else assert.equal(call.url.searchParams.get(key), String(value));
    }
  }
});

test('Identity search sends its field filters as one JSON value and its delegate as a plain id, the way the server reads them', async context => {
  let request;
  context.mock.method(globalThis, 'fetch', async url => {
    request = new URL(url);
    return new Response(JSON.stringify({ items: [], cursor: null }), { headers: { 'content-type': 'application/json' } });
  });
  const api = createAdmin({ apiUrl: 'https://users.test', apiToken: 'arky_api_ttttttttttttttttttttttttttttttttttttttttttA' }).identities;
  const filters = [
    { type: 'date', key: `record.${RECORD_ID}.birth_date`, operation: 'equals', value: '1990-05-01' },
    { type: 'absent', key: `record.${RECORD_ID}.allergies` },
  ];
  assert.deepEqual(await api.find({ tenant_id: TENANT_ID, filters, delegate_identity_id: FIRST_ID, record_ids: [RECORD_ID] }), { items: [], cursor: null });
  assert.equal(request.pathname, `/v1/tenants/${TENANT_ID}/identities`);
  assert.equal(
    request.search,
    `?filters=${encodeURIComponent(JSON.stringify(filters))}&delegate_identity_id=${FIRST_ID}&record_ids=${encodeURIComponent(JSON.stringify([RECORD_ID]))}`,
  );
  assert.deepEqual(request.searchParams.getAll('filters').map(value => JSON.parse(value)), [filters]);
  assert.equal(request.searchParams.get('delegate_identity_id'), FIRST_ID);
  assert.deepEqual(JSON.parse(request.searchParams.get('record_ids')), [RECORD_ID]);
});

test('Identity exact-ID batches preserve request order without adding discovery controls', async context => {
  let request;
  const user = id => ({
    id,
    tenant_id: TENANT_ID,
    key: id,
    addresses: [],
    records: [],
    status: { type: 'active' },
    channels: [],
    pin: { type: 'none' },
    created_at: 1_700_000_000_000,
    updated_at: 1_700_000_000_000,
    access: 'read',
  });
  const row = (id, has_cart) => ({ user: user(id), contacts: [], has_cart, has_user_action: false, has_order: false, latest_order_contact: null });
  const response = { items: [row(SECOND_ID, false), row(FIRST_ID, true)], cursor: null };
  context.mock.method(globalThis, 'fetch', async url => {
    request = new URL(url);
    return new Response(JSON.stringify(response), { headers: { 'content-type': 'application/json' } });
  });
  const api = createAdmin({ apiUrl: 'https://users.test', apiToken: 'arky_api_ttttttttttttttttttttttttttttttttttttttttttA' }).identities;
  assert.deepEqual(await api.find({ tenant_id: TENANT_ID, ids: [SECOND_ID, FIRST_ID] }), response);
  assert.equal(request.pathname, `/v1/tenants/${TENANT_ID}/identities`);
  assert.deepEqual(JSON.parse(request.searchParams.get('ids')), [SECOND_ID, FIRST_ID]);
  for (const field of ['tenant_id', 'query', 'sort_field', 'limit', 'cursor']) assert.equal(request.searchParams.has(field), false);
});

test('A list row names each of its identity channels as a verified or unverified contact, and its identity carries tenant_id directly', async context => {
  const channels = [
    { type: 'unverified_phone', number: '+38761111111', language: 'bs' },
    { type: 'phone', number: '+38761222222', language: 'bs', since: 1, last_used_at: 2 },
    { type: 'email', email: 'ana@example.test', language: 'en', since: 1, last_used_at: 3 },
  ];
  const contacts = [
    { status: 'unverified', address: { type: 'phone', number: '+38761111111' } },
    { status: 'verified', address: { type: 'phone', number: '+38761222222' } },
    { status: 'verified', address: { type: 'email', email: 'ana@example.test' } },
  ];
  const response = {
    items: [{
      user: {
        id: FIRST_ID,
        tenant_id: TENANT_ID,
        key: FIRST_ID,
        addresses: [],
        records: [],
        status: { type: 'suspended', at: 4 },
        channels,
        pin: { type: 'set', since: 1 },
        created_at: 1,
        updated_at: 4,
        access: 'read',
      },
      contacts,
      has_cart: false,
      has_user_action: false,
      has_order: false,
      latest_order_contact: null,
    }],
    cursor: null,
  };
  context.mock.method(globalThis, 'fetch', async () =>
    new Response(JSON.stringify(response), { headers: { 'content-type': 'application/json' } }));
  const api = createAdmin({ apiUrl: 'https://users.test', apiToken: 'arky_api_ttttttttttttttttttttttttttttttttttttttttttA' }).identities;
  const page = await api.find({ tenant_id: TENANT_ID });
  assert.deepEqual(page.items[0].contacts, contacts);
  assert.deepEqual(page.items[0].user.channels, channels);
  assert.equal(page.items[0].user.tenant_id, TENANT_ID);
  assert.equal('type' in page.items[0].user, false);
  assert.equal('blocks' in page.items[0].user, false);
  assert.equal('identity' in page.items[0], false);
  assert.equal('logins' in page.items[0], false);
  assert.deepEqual(page.items[0].contacts.map((contact) => contact.address.type), ['phone', 'phone', 'email']);
});
