import assert from 'node:assert/strict';
import test from 'node:test';
import { createArky } from '../dist/index.js';
import { fixedIdFactories } from './helpers/arky-fixtures.mjs';

const TENANT_ID = '3f8b6d21-c7a4-4e09-9d15-7b2e0a4c6f18';

test('Media query preserves combined filters, ordering and empty-page continuation', async context => {
  const calls = [];
  context.mock.method(globalThis, 'fetch', async (url, init = {}) => {
    calls.push({ url: new URL(url), method: init.method, body: init.body ? JSON.parse(init.body) : null });
    return new Response(JSON.stringify({ items: [], cursor: calls.length === 1 ? 'media:+/=' : null }),
      { headers: { 'content-type': 'application/json' } });
  });
  const arky = createArky({ apiUrl: 'https://media.test', apiToken: 'arky_api_ttttttttttttttttttttttttttttttttttttttttttA' });
  const api = arky.media;
  const filters = { query: 'invoice', ids: ['media-a', 'media-b'], type: 'pdf', limit: 1,
    sort_field: 'file_name', sort_direction: 'asc' };
  const first = await api.find({ space_id: TENANT_ID, index: 'media', ...filters });
  assert.deepEqual(first, { items: [], cursor: 'media:+/=' });
  assert.deepEqual(await api.find({ space_id: TENANT_ID, index: 'media', ...filters, cursor: first.cursor }), { items: [], cursor: null });
  assert.equal(calls[1].body.cursor, first.cursor);
  for (const call of calls) {
    assert.equal(call.url.pathname, `/v1/tenants/${TENANT_ID}/media/query`);
    assert.equal(call.method, 'POST');
    assert.equal(call.body.index, 'media');
    for (const [key, value] of Object.entries(filters)) {
      assert.deepEqual(call.body[key], value);
    }
  }
});

test('Media read by id and query batch filters route to unified tenant endpoints', async context => {
  const tenantId = '5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19';
  const mediaId = '6c1e9a47-2b58-4f03-8d6a-1e7c3b9f5a20';
  const calls = [];
  const item = { id: mediaId, space_id: tenantId };
  context.mock.method(globalThis, 'fetch', async (url, init = {}) => {
    const body = init.body ? JSON.parse(init.body) : null;
    calls.push({ url: new URL(url), method: init.method ?? 'GET', body });
    return new Response(JSON.stringify(init.method === 'POST' ? { items: [item], cursor: null } : item), { headers: { 'content-type': 'application/json' } });
  });
  const arky = createArky({ ...fixedIdFactories, apiUrl: 'https://media.test' });
  assert.deepEqual(await arky.media.get({ space_id: tenantId, id: mediaId }), item);
  assert.deepEqual(await arky.media.find({ space_id: tenantId, index: 'media', ids: [mediaId] }), { items: [item], cursor: null });
  assert.deepEqual(calls.map(({ url, method, body }) => [method, url.pathname, body]), [
    ['GET', `/v1/tenants/${tenantId}/media/${mediaId}`, null],
    ['POST', `/v1/tenants/${tenantId}/media/query`, { index: 'media', ids: [mediaId] }],
  ]);
});

test('A spoken prompt is made under the app-picked media id with its login and voice, and voices are listed for one login', async context => {
  const calls = [];
  const mediaId = '6c1e9a47-2b58-4f03-8d6a-1e7c3b9f5a20';
  const media = {
    id: mediaId,
    space_id: TENANT_ID,
    file_name: `spoken-prompt-${mediaId}.mp3`,
    type: {
      type: 'public',
      generation_id: '4d8b2f61-9a37-4c05-8e1d-6b3f9a0c2e75',
      alt: { bs: 'Dobar dan, ovdje ordinacija.' },
      content: { type: 'audio', format: 'mp3', original: { size_bytes: 24_000, sha256: 'b'.repeat(64), url: `https://media.test/${TENANT_ID}/${mediaId}.mp3` } },
    },
    status: { type: 'active' },
    created_at: 1,
    updated_at: 1,
  };
  const voices = { items: [{ voice_id: 'JBFqnCBsd6RMkjVDRZzb', name: 'George', preview_url: null, languages: ['bs', 'en'] }], cursor: 'voices:+/=' };
  context.mock.method(globalThis, 'fetch', async (url, init = {}) => {
    const call = { url: new URL(url), method: init.method ?? 'GET', body: init.body ? JSON.parse(init.body) : null };
    calls.push(call);
    return new Response(JSON.stringify(call.method === 'POST' ? media : voices), { headers: { 'content-type': 'application/json' } });
  });
  const api = createArky({ apiUrl: 'https://media.test', apiToken: 'arky_api_ttttttttttttttttttttttttttttttttttttttttttA' }).media;
  const tenantProviderId = '2d7f4b19-8c35-4a60-9e12-5b3d7f1a9c46';
  const parentProviderId = '9a3c5e71-4b28-4d06-8f1a-2c7e9b5d3f60';
  const prompt = { media_id: media.id, text: 'Dobar dan, ovdje ordinacija.', language: 'bs', provider_id: tenantProviderId, voice: { type: 'eleven_labs', voice_id: 'JBFqnCBsd6RMkjVDRZzb' } };
  assert.deepEqual(await api.speak({ space_id: TENANT_ID, ...prompt }), media);
  assert.deepEqual(await api.findVoices({ space_id: TENANT_ID, provider_id: tenantProviderId }), voices);
  assert.deepEqual(await api.findVoices({ space_id: TENANT_ID, provider_id: parentProviderId, limit: 10, cursor: voices.cursor }), voices);
  assert.deepEqual(calls.map(({ url, method, body }) => [method, url.pathname, Object.fromEntries(url.searchParams), body]), [
    ['POST', `/v1/tenants/${TENANT_ID}/spoken-prompts`, {}, prompt],
    ['GET', `/v1/tenants/${TENANT_ID}/voices`, { provider_id: tenantProviderId }, null],
    ['GET', `/v1/tenants/${TENANT_ID}/voices`, { provider_id: parentProviderId, limit: '10', cursor: voices.cursor }, null],
  ]);
  await assert.rejects(async () => api.speak({ space_id: TENANT_ID, ...prompt, media_id: 'greeting' }), TypeError);
  await assert.rejects(async () => api.speak({ space_id: 'shop', ...prompt }), TypeError);
  assert.equal(calls.length, 3);
});
