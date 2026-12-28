import assert from 'node:assert/strict';
import test from 'node:test';
import { createArky } from '../dist/index.js';

const SPACE_ID = '9c2e5b74-1f38-4a6d-8b05-3e7f0a9d6c12';
const IDENTITY_ID = '4f0c1d2e-8a6b-4c3d-9e5f-6a7b8c9d0e1f';

test('A patient export queries one section at a time with optional pagination limit and cursor', async context => {
  const calls = [];
  const response = {
    section: 'profile',
    items: [{
      id: IDENTITY_ID,
      space_id: SPACE_ID,
      type: {
        type: 'person',
        key: IDENTITY_ID,
        status: { type: 'active' },
        channels: [{ type: 'email', email: 'patient@example.test', language: 'en', since: 1_700_000_000_000, last_used_at: 1_700_000_000_001 }],
        pin: { type: 'none' },
        addresses: [],
      },
      created_at: 1_700_000_000_000,
      updated_at: 1_700_000_000_001,
    }],
    cursor: null,
    exported_at: 1000,
  };
  context.mock.method(globalThis, 'fetch', async (url, init = {}) => {
    calls.push({ url: new URL(url), method: init.method ?? 'GET', body: init.body });
    return new Response(JSON.stringify(response), { headers: { 'content-type': 'application/json' } });
  });
  const api = createArky({ apiUrl: 'https://users.test', apiToken: 'arky_api_ttttttttttttttttttttttttttttttttttttttttttA' }).identities;
  const exported = await api.export({ space_id: SPACE_ID, id: IDENTITY_ID, section: 'profile', limit: 25, cursor: 'cur_1' });
  assert.deepEqual(exported, response);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url.pathname, `/v1/spaces/${SPACE_ID}/identities/${IDENTITY_ID}/export`);
  assert.equal(calls[0].method, 'GET');
  assert.equal(calls[0].body, undefined);
  assert.deepEqual(Object.fromEntries(calls[0].url.searchParams.entries()), {
    section: 'profile',
    limit: '25',
    cursor: 'cur_1',
  });
});
