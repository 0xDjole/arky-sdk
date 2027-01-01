import assert from 'node:assert/strict';
import test from 'node:test';
import { createArky } from '../dist/index.js';

const SPACE_ID = '9c2e5b74-1f38-4a6d-8b05-3e7f0a9d6c12';
const RECORD_ID = '2b6d8f10-4c3e-4a57-9d21-7e5f3a1c8b64';
const COLLECTION_ID = '4d8f0a2c-6e1b-4c35-8a79-0b2d4f6e8c13';
const PERSON_FIELD_ID = '6e0a2c4d-8f3b-4d57-9b91-1c3e5a7f9d24';
const SIZE_FIELD_ID = '7f1b3d5e-9a4c-4e68-8ca2-2d4f6b8a0e35';
const BIRTH_FIELD_ID = '8a2c4e6f-0b5d-4f79-9db3-3e5a7c9b1f46';
const FIRST_ID = '5a7c9e1b-3d2f-4b68-8a0c-6e4d2f8b1a37';
const SECOND_ID = '8e0a2c4f-6b1d-4e93-b7f5-1d3c5e7a9b20';

test('Identity query retains combined predicates, native ordering and empty-page continuation', async context => {
  const calls = [];
  context.mock.method(globalThis, 'fetch', async (url, init = {}) => {
    calls.push({ url: new URL(url), method: init.method, body: init.body ? JSON.parse(init.body) : null });
    return new Response(JSON.stringify({ items: [], cursor: calls.length === 1 ? 'user:+/=' : null }),
      { headers: { 'content-type': 'application/json' } });
  });
  const client = createArky({ apiUrl: 'https://users.test', apiToken: 'arky_api_ttttttttttttttttttttttttttttttttttttttttttA' });
  const filters = { query: 'buyer', type: 'verified', has_cart: false, has_user_action: true,
    limit: 1, sort_field: 'updated_at', sort_direction: 'asc',
    has_delegate: true,
    records: [
      { type: 'text', collection_id: COLLECTION_ID, link_field_id: PERSON_FIELD_ID, field_id: SIZE_FIELD_ID, values: ['large'] },
      { type: 'linked_to', record_ids: [RECORD_ID], include_descendants: false },
    ] };
  const first = await client.identities.find({ space_id: SPACE_ID, index: 'identities', ...filters });
  assert.deepEqual(first, { items: [], cursor: 'user:+/=' });
  assert.deepEqual(await client.identities.find({ space_id: SPACE_ID, index: 'identities', ...filters, cursor: first.cursor }), { items: [], cursor: null });
  assert.equal(calls[1].body.cursor, first.cursor);
  for (const call of calls) {
    assert.equal(call.url.pathname, `/v1/spaces/${SPACE_ID}/identities/query`);
    assert.equal(call.method, 'POST');
    assert.equal(call.body.index, 'identities');
    for (const [key, value] of Object.entries(filters)) {
      assert.deepEqual(call.body[key], value);
    }
  }
});

test('Identity query filters by the values of the records linked to a person', async context => {
  let request;
  let body;
  context.mock.method(globalThis, 'fetch', async (url, init = {}) => {
    request = new URL(url);
    body = init.body ? JSON.parse(init.body) : null;
    return new Response(JSON.stringify({ items: [], cursor: null }), { headers: { 'content-type': 'application/json' } });
  });
  const client = createArky({ apiUrl: 'https://users.test', apiToken: 'arky_api_ttttttttttttttttttttttttttttttttttttttttttA' });
  const records = [
    { type: 'date', collection_id: COLLECTION_ID, link_field_id: PERSON_FIELD_ID, field_id: BIRTH_FIELD_ID, operation: 'equals', value: '1990-05-01' },
    { type: 'linked_to', record_ids: [RECORD_ID], include_descendants: true },
  ];
  assert.deepEqual(await client.identities.find({ space_id: SPACE_ID, index: 'identities', records, has_contact: true }), { items: [], cursor: null });
  assert.equal(request.pathname, `/v1/spaces/${SPACE_ID}/identities/query`);
  assert.deepEqual(body, { index: 'identities', records, has_contact: true });
});

test('Identity query answers one row per person in the order of the server, with what the person has', async context => {
  let request;
  let body;
  const user = id => ({
    id,
    space_id: SPACE_ID,
    type: {
      type: 'person',
      key: id,
      status: { type: 'active' },
      channels: [],
      pin: { type: 'none' },
      addresses: [],
    },
    created_at: 1_700_000_000_000,
    updated_at: 1_700_000_000_000,
    access: 'read',
  });
  const row = (id, has_cart, delegate_identity_ids) => ({ user: user(id), contacts: [], delegate_identity_ids, has_cart, has_user_action: false, has_order: false, latest_order_contact: null });
  const response = { items: [row(SECOND_ID, false, []), row(FIRST_ID, true, [SECOND_ID])], cursor: null };
  context.mock.method(globalThis, 'fetch', async (url, init = {}) => {
    request = new URL(url);
    body = init.body ? JSON.parse(init.body) : null;
    return new Response(JSON.stringify(response), { headers: { 'content-type': 'application/json' } });
  });
  const client = createArky({ apiUrl: 'https://users.test', apiToken: 'arky_api_ttttttttttttttttttttttttttttttttttttttttttA' });
  assert.deepEqual(await client.identities.find({ space_id: SPACE_ID, index: 'identities', sort_field: 'email', sort_direction: 'desc' }), response);
  assert.equal(request.pathname, `/v1/spaces/${SPACE_ID}/identities/query`);
  assert.deepEqual(body, { index: 'identities', sort_field: 'email', sort_direction: 'desc' });
});

test('A list row names each of its identity channels as a verified or unverified contact, and its identity carries space_id directly', async context => {
  const channels = [
    { type: 'unverified_phone', number: '+38761111111', language: 'bs' },
    { type: 'phone', number: '+38761222222', language: 'bs', since: 1, last_used_at: 2, alerts: true },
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
        space_id: SPACE_ID,
        type: {
          type: 'person',
          key: FIRST_ID,
          status: { type: 'suspended', at: 4 },
          channels,
          pin: { type: 'set', since: 1 },
          addresses: [],
        },
        created_at: 1,
        updated_at: 4,
        access: 'read',
      },
      contacts,
      delegate_identity_ids: [],
      has_cart: false,
      has_user_action: false,
      has_order: false,
      latest_order_contact: null,
    }],
    cursor: null,
  };
  context.mock.method(globalThis, 'fetch', async () =>
    new Response(JSON.stringify(response), { headers: { 'content-type': 'application/json' } }));
  const client = createArky({ apiUrl: 'https://users.test', apiToken: 'arky_api_ttttttttttttttttttttttttttttttttttttttttttA' });
  const page = await client.identities.find({ space_id: SPACE_ID, index: 'identities' });
  assert.deepEqual(page.items[0].contacts, contacts);
  assert.deepEqual(page.items[0].user.type.channels, channels);
  assert.equal(page.items[0].user.space_id, SPACE_ID);
  assert.equal(page.items[0].user.type.type, 'person');
  assert.equal('blocks' in page.items[0].user, false);
  assert.equal('records' in page.items[0].user, false);
  assert.equal('identity' in page.items[0], false);
  assert.equal('logins' in page.items[0], false);
  assert.deepEqual(page.items[0].contacts.map((contact) => contact.address.type), ['phone', 'phone', 'email']);
});

test('Identity record query asks for people who have a contact, an order or a value in a field of their own record', async context => {
  const calls = [];
  const answer = { items: [], cursor: null };
  context.mock.method(globalThis, 'fetch', async (url, init = {}) => {
    calls.push({ path: new URL(url).pathname, method: init.method, body: JSON.parse(init.body) });
    return new Response(JSON.stringify(answer), { headers: { 'content-type': 'application/json' } });
  });
  const client = createArky({ apiUrl: 'https://users.test', apiToken: 'arky_api_ttttttttttttttttttttttttttttttttttttttttttA' });
  const any_present = ['contact', 'order', { collection_id: COLLECTION_ID, link_field_id: PERSON_FIELD_ID, field_id: BIRTH_FIELD_ID }];
  assert.deepEqual(await client.identities.findRecords({ space_id: SPACE_ID, index: 'patients', any_present, limit: 20 }), answer);
  assert.deepEqual(calls, [
    { path: `/v1/spaces/${SPACE_ID}/identities/records/query`, method: 'POST', body: { index: 'patients', any_present, limit: 20 } },
  ]);
});
