import assert from 'node:assert/strict';
import test from 'node:test';
import { createAdmin } from '../dist/admin.js';

const TENANT_ID = '9c2e5b74-1f38-4a6d-8b05-3e7f0a9d6c12';
const IDENTITY_ID = '4f0c1d2e-8a6b-4c3d-9e5f-6a7b8c9d0e1f';

test('A patient export is one GET on the identity that answers every part and names what was cut', async context => {
  const calls = [];
  const response = {
    identity: {
      id: IDENTITY_ID,
      key: IDENTITY_ID,
      type: { type: 'tenant', tenant_id: TENANT_ID, addresses: [], records: [] },
      status: { type: 'active' },
      channels: [{ type: 'email', email: 'patient@example.test', language: 'en', since: 1_700_000_000_000, last_used_at: 1_700_000_000_001 }],
      pin: { type: 'none' },
      blocks: [],
      created_at: 1_700_000_000_000,
      updated_at: 1_700_000_000_001,
    },
    company_identity_access: [{ company_id: 'company', company_name: 'Firma', locations: { type: 'all' }, status: { type: 'active', identity_id: IDENTITY_ID }, access_ids: ['buyer'], created_at: 1, updated_at: 2 }],
    booking_lines: [],
    records: [{ record: { id: 'chart' }, files: [{ media_id: 'scan', link: { url: 'https://files.test/scan', expires_at: 300000 } }] }],
    conversations: [{
      conversation: { id: 'conversation' },
      messages: [{ id: 'message' }],
      attachments: [{ conversation_message_id: 'message', media_id: 'photo', link: { url: 'https://files.test/photo', expires_at: 300000 } }],
      recordings: [{ conversation_message_id: 'call', link: { url: 'https://files.test/call', expires_at: 300000 } }],
    }],
    cut: [{ part: 'company_identity_access', reason: 'grant' }, { part: 'calls', reason: 'grant' }, { part: 'records', reason: 'size' }],
    exported_at: 1000,
  };
  context.mock.method(globalThis, 'fetch', async (url, init = {}) => {
    calls.push({ url: new URL(url), method: init.method ?? 'GET', body: init.body });
    return new Response(JSON.stringify(response), { headers: { 'content-type': 'application/json' } });
  });
  const api = createAdmin({ apiUrl: 'https://users.test', apiToken: 'arky_api_ttttttttttttttttttttttttttttttttttttttttttA' }).identities;
  const exported = await api.export({ tenant_id: TENANT_ID, id: IDENTITY_ID });
  assert.deepEqual(exported, response);
  assert.equal('logins' in exported, false, 'channels travel on the identity, so the export has no login list');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url.pathname, `/v1/tenants/${TENANT_ID}/identities/${IDENTITY_ID}/export`);
  assert.equal(calls[0].method, 'GET');
  assert.equal(calls[0].body, undefined);
  assert.equal([...calls[0].url.searchParams.keys()].length, 0, 'the export takes no query');
});
