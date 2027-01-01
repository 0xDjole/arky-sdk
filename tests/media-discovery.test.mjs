import assert from 'node:assert/strict';
import test from 'node:test';
import { createArky, getImageUrl, mediaContentType, mediaVisibility } from '../dist/index.js';
import { fixedIdFactories } from './helpers/arky-fixtures.mjs';

const SPACE_ID = '3f8b6d21-c7a4-4e09-9d15-7b2e0a4c6f18';

test('Media query preserves combined filters, ordering and empty-page continuation', async context => {
  const calls = [];
  context.mock.method(globalThis, 'fetch', async (url, init = {}) => {
    calls.push({ url: new URL(url), method: init.method, body: init.body ? JSON.parse(init.body) : null });
    return new Response(JSON.stringify({ items: [], cursor: calls.length === 1 ? 'media:+/=' : null }),
      { headers: { 'content-type': 'application/json' } });
  });
  const arky = createArky({ apiUrl: 'https://media.test', apiToken: 'arky_api_ttttttttttttttttttttttttttttttttttttttttttA' });
  const api = arky.media;
  const filters = { query: 'invoice', type: 'pdf', limit: 1,
    sort_field: 'file_name', sort_direction: 'asc' };
  const first = await api.find({ space_id: SPACE_ID, index: 'media', ...filters });
  assert.deepEqual(first, { items: [], cursor: 'media:+/=' });
  assert.deepEqual(await api.find({ space_id: SPACE_ID, index: 'media', ...filters, cursor: first.cursor }), { items: [], cursor: null });
  assert.equal(calls[1].body.cursor, first.cursor);
  for (const call of calls) {
    assert.equal(call.url.pathname, `/v1/spaces/${SPACE_ID}/media/query`);
    assert.equal(call.method, 'POST');
    assert.equal(call.body.index, 'media');
    for (const [key, value] of Object.entries(filters)) {
      assert.deepEqual(call.body[key], value);
    }
  }
});

test('Media is read by id and searched by name on the named space', async context => {
  const spaceId = '5e9b3d71-c826-4a04-b7f5-0d2a8e6c4f19';
  const mediaId = '6c1e9a47-2b58-4f03-8d6a-1e7c3b9f5a20';
  const calls = [];
  const item = { id: mediaId, space_id: spaceId };
  context.mock.method(globalThis, 'fetch', async (url, init = {}) => {
    const pathname = new URL(url).pathname;
    const body = init.body ? JSON.parse(init.body) : null;
    calls.push({ url: new URL(url), method: init.method ?? 'GET', body });
    const payload = pathname.endsWith('/media/by-ids') ? [item] : init.method === 'POST' ? { items: [item], cursor: null } : item;
    return new Response(JSON.stringify(payload), { headers: { 'content-type': 'application/json' } });
  });
  const arky = createArky({ ...fixedIdFactories, apiUrl: 'https://media.test' });
  assert.deepEqual(await arky.media.get({ space_id: spaceId, id: mediaId }), item);
  assert.deepEqual(await arky.media.find({ space_id: spaceId, index: 'media', query: 'logo' }), { items: [item], cursor: null });
  assert.deepEqual(await arky.media.findByIds({ space_id: spaceId, ids: [mediaId] }), [item]);
  assert.deepEqual(await arky.media.findByIds({ space_id: spaceId, ids: [] }), []);
  await assert.rejects(async () => arky.media.findByIds({ space_id: spaceId, ids: ['not-a-uuid'] }), TypeError);
  assert.deepEqual(calls.map(({ url, method, body }) => [method, url.pathname, body]), [
    ['GET', `/v1/spaces/${spaceId}/media/${mediaId}`, null],
    ['POST', `/v1/spaces/${spaceId}/media/query`, { index: 'media', query: 'logo' }],
    ['POST', `/v1/spaces/${spaceId}/media/by-ids`, { ids: [mediaId] }],
  ]);
});

test('A spoken prompt is made under the app-picked media id with its login and voice, and voices are listed for one login', async context => {
  const calls = [];
  const mediaId = '6c1e9a47-2b58-4f03-8d6a-1e7c3b9f5a20';
  const media = {
    id: mediaId,
    space_id: SPACE_ID,
    file_name: `spoken-prompt-${mediaId}.mp3`,
    type: {
      type: 'public_audio',
      generation_id: '4d8b2f61-9a37-4c05-8e1d-6b3f9a0c2e75',
      format: 'mp3',
      original: { size_bytes: 24_000, sha256: 'b'.repeat(64), url: `https://media.test/${SPACE_ID}/${mediaId}.mp3` },
    },
    created_at: 1,
    updated_at: 1,
  };
  const voices = { items: [{ voice_id: 'JBFqnCBsd6RMkjVDRZzb', name: 'George', category: 'premade', labels: { accent: 'british' }, preview_url: null }], cursor: 'voices:+/=' };
  context.mock.method(globalThis, 'fetch', async (url, init = {}) => {
    const call = { url: new URL(url), method: init.method ?? 'GET', body: init.body ? JSON.parse(init.body) : null };
    calls.push(call);
    return new Response(JSON.stringify(call.method === 'POST' ? media : voices), { headers: { 'content-type': 'application/json' } });
  });
  const api = createArky({ apiUrl: 'https://media.test', apiToken: 'arky_api_ttttttttttttttttttttttttttttttttttttttttttA' }).media;
  const spaceProviderId = '2d7f4b19-8c35-4a60-9e12-5b3d7f1a9c46';
  const parentProviderId = '9a3c5e71-4b28-4d06-8f1a-2c7e9b5d3f60';
  const prompt = { media_id: media.id, text: 'Dobar dan, ovdje ordinacija.', language: 'bs', provider_id: spaceProviderId, voice: { type: 'eleven_labs', voice_id: 'JBFqnCBsd6RMkjVDRZzb' } };
  assert.deepEqual(await api.speak({ space_id: SPACE_ID, ...prompt }), media);
  assert.deepEqual(await api.findVoices({ space_id: SPACE_ID, provider_id: spaceProviderId }), voices);
  assert.deepEqual(await api.findVoices({ space_id: SPACE_ID, provider_id: parentProviderId, limit: 10, cursor: voices.cursor }), voices);
  assert.deepEqual(calls.map(({ url, method, body }) => [method, url.pathname, Object.fromEntries(url.searchParams), body]), [
    ['POST', `/v1/spaces/${SPACE_ID}/spoken-prompts`, {}, prompt],
    ['GET', `/v1/spaces/${SPACE_ID}/voices`, { provider_id: spaceProviderId }, null],
    ['GET', `/v1/spaces/${SPACE_ID}/voices`, { provider_id: parentProviderId, limit: '10', cursor: voices.cursor }, null],
  ]);
  await assert.rejects(async () => api.speak({ space_id: SPACE_ID, ...prompt, media_id: 'greeting' }), TypeError);
  await assert.rejects(async () => api.speak({ space_id: 'shop', ...prompt }), TypeError);
  assert.equal(calls.length, 3);
});

test('The one type of a file says who may see it and what it is, and only a public file has an address', () => {
  const file = url => ({ size_bytes: 10, sha256: 'a'.repeat(64), ...(url ? { url } : {}) });
  const picture = url => ({ ...file(url), width_px: 20, height_px: 10 });
  const sizes = url => ['thumbnail', 'small', 'medium', 'large'].map(size => ({ type: size, image: picture(url && `${url}/${size}`) }));
  const media = type => ({ id: '6c1e9a47-2b58-4f03-8d6a-1e7c3b9f5a20', space_id: SPACE_ID, file_name: 'file', type, created_at: 1, updated_at: 1 });
  const known = [
    ['public_image', 'public', 'image'], ['public_video', 'public', 'video'], ['public_audio', 'public', 'audio'], ['public_pdf', 'public', 'pdf'],
    ['private_space_image', 'private', 'image'], ['private_space_video', 'private', 'video'], ['private_space_audio', 'private', 'audio'], ['private_space_pdf', 'private', 'pdf'], ['private_space_binary', 'private', 'binary'],
    ['private_identity_image', 'private', 'image'], ['private_identity_video', 'private', 'video'], ['private_identity_audio', 'private', 'audio'], ['private_identity_pdf', 'private', 'pdf'], ['private_identity_binary', 'private', 'binary'],
  ];
  for (const [type, visibility, content] of known) {
    assert.equal(mediaVisibility({ type }), visibility, type);
    assert.equal(mediaContentType({ type }), content, type);
  }
  const image = media({ type: 'public_image', generation_id: 'generation', alt: { type: 'none' }, format: 'png', original: picture('https://media.test/logo/original'), sizes: sizes('https://media.test/logo') });
  assert.equal(getImageUrl(image), 'https://media.test/logo/original');
  assert.equal(getImageUrl(image, 'small'), 'https://media.test/logo/small');
  assert.equal(getImageUrl(media({ type: 'public_pdf', generation_id: 'generation', original: file('https://media.test/menu.pdf') })), 'https://media.test/menu.pdf');
  assert.equal(getImageUrl(media({ type: 'private_space_image', format: 'png', sizes: sizes(null) })), null);
  assert.equal(getImageUrl(null), null);
});
