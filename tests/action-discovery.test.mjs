import assert from 'node:assert/strict';
import test from 'node:test';
import { createArky } from '../dist/index.js';

const TENANT_ID = '0f7c2d4e-5a61-4b8c-9d3e-2f1a6b7c8d90';

test('Action index query preserves User scope and empty-page continuation', async context => {
  const calls = [];
  context.mock.method(globalThis, 'fetch', async (url, init = {}) => {
    calls.push({ url: new URL(url), method: init.method, body: JSON.parse(String(init.body)) });
    return new Response(JSON.stringify({ items: [], cursor: calls.length === 1 ? 'action:+/=' : null }),
      { headers: { 'content-type': 'application/json' } });
  });
  const arky = createArky({ apiUrl: 'https://actions.test' });
  assert.equal('find' in arky.actions, true);
  assert.equal('findKeys' in arky.actions, true);
  const first = await arky.actions.find({ space_id: TENANT_ID, index: 'actions', identity_id: 'user', limit: 1 });
  assert.deepEqual(first, { items: [], cursor: 'action:+/=' });
  assert.deepEqual(await arky.actions.find({ space_id: TENANT_ID, index: 'actions', identity_id: 'user', limit: 1, cursor: first.cursor }), { items: [], cursor: null });
  assert.equal(calls[1].body.cursor, first.cursor);
  for (const call of calls) {
    assert.equal(call.method, 'POST');
    assert.equal(call.url.pathname, `/v1/tenants/${TENANT_ID}/actions/query`);
    assert.equal(call.body.index, 'actions');
    assert.equal(call.body.identity_id, 'user');
    assert.equal(call.body.limit, 1);
  }
});
