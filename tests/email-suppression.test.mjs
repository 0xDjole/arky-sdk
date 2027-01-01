import assert from "node:assert/strict";
import test from "node:test";
import { createArky } from "../dist/index.js";

const spaceId = "c8b7fcf9-d026-483a-a549-c6c9bab678e2";
const id = "78e6daf8-0253-47ac-956a-75b998f838f0";
const baseUrl = "https://email-restriction-contract.test";
const record = {
  id,
  space_id: spaceId,
  type: { type: "email_block", email: "person@example.com", note: "Operator explanation" },
  created_at: 0,
  updated_at: 1_800_000_000_123,
};

function client() {
  return createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" }).identities.messageSuppression;
}

function response(value) {
  return new Response(JSON.stringify(value), { status: 200, headers: { "content-type": "application/json" } });
}

test("suppressions are blocked and released by explicit commands with the app's id, a note and the version", async (context) => {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url: new URL(url), method: init.method, body: JSON.parse(init.body), headers: new Headers(init.headers) });
    return response(record);
  });
  const restrictions = client();
  const activation = { space_id: spaceId, id, email: "person@example.com", note: "Operator explanation" };
  const phoneActivation = { space_id: spaceId, id, number: "+38761000000", note: "Asked by phone" };
  assert.deepEqual(await restrictions.blockEmail(activation, { headers: { "X-Trace-Id": "restriction-test" } }), record);
  await restrictions.blockEmail(activation);
  await restrictions.recordUnsubscribe({ ...activation, expected_updated_at: 1_800_000_000_123 });
  await restrictions.blockPhone(phoneActivation);
  await restrictions.recordPhoneUnsubscribe(phoneActivation);
  const release = { space_id: spaceId, id, expected_updated_at: 1_800_000_000_123, note: "Recipient requested this change" };
  await restrictions.releaseEmail(release);
  const override = "a3e9b60e-39cf-4508-8d2a-0b1d63c5f6cd";
  await restrictions.recordResubscribe({ ...release, space_id: override });
  await restrictions.releasePhone(release);
  assert.equal(calls.length, 8);
  assert.deepEqual(calls.map((call) => call.method), Array(8).fill("POST"));
  assert.deepEqual(calls.map((call) => call.url.pathname), [
    `/v1/spaces/${spaceId}/message-suppressions/block-email`,
    `/v1/spaces/${spaceId}/message-suppressions/block-email`,
    `/v1/spaces/${spaceId}/message-suppressions/record-unsubscribe`,
    `/v1/spaces/${spaceId}/message-suppressions/block-phone`,
    `/v1/spaces/${spaceId}/message-suppressions/record-phone-unsubscribe`,
    `/v1/spaces/${spaceId}/message-suppressions/${id}/unblock-email`,
    `/v1/spaces/${override}/message-suppressions/${id}/record-resubscribe`,
    `/v1/spaces/${spaceId}/message-suppressions/${id}/release-phone`,
  ]);
  const { space_id: _space, ...activationBody } = activation;
  const { space_id: _phoneSpace, ...phoneBody } = phoneActivation;
  assert.deepEqual(calls[0].body, activationBody);
  assert.deepEqual(calls[1].body, activationBody);
  assert.deepEqual(calls[2].body, { ...activationBody, expected_updated_at: 1_800_000_000_123 });
  assert.deepEqual(calls[3].body, phoneBody);
  assert.deepEqual(calls[4].body, phoneBody);
  assert.deepEqual(calls[5].body, { note: release.note, expected_updated_at: release.expected_updated_at });
  assert.deepEqual(calls[7].body, { note: release.note, expected_updated_at: release.expected_updated_at });
  assert.equal(calls[0].headers.get("X-Trace-Id"), "restriction-test");
  for (const call of calls) {
    for (const field of ["type", "status", "changed_by", "space_id", "identity_id", "request_id", "expected_version"]) {
      assert.equal(field in call.body, false, field);
    }
  }
  for (const invented of [undefined, "operator-request", id.toUpperCase()]) {
    await assert.rejects(async () => restrictions.blockEmail({ ...activation, id: invented }), TypeError);
    await assert.rejects(async () => restrictions.recordUnsubscribe({ ...activation, id: invented }), TypeError);
    await assert.rejects(async () => restrictions.blockPhone({ ...phoneActivation, id: invented }), TypeError);
    await assert.rejects(async () => restrictions.recordPhoneUnsubscribe({ ...phoneActivation, id: invented }), TypeError);
  }
  await assert.rejects(async () => restrictions.blockEmail({ ...activation, space_id: undefined }), TypeError);
  assert.equal(calls.length, 8);
  for (const method of ["delete", "update", "releaseAll", "sendAnyway", "unsubscribe", "block", "unblock"]) {
    assert.equal(method in restrictions, false, method);
  }
  const admin = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  for (const removed of ["emailSuppression", "suppression"]) assert.equal(removed in admin.identities, false, removed);
  assert.equal("messageSuppression" in admin, false);
  assert.equal("query" in admin, false);
});

test("suppression queries keep their flat types, empty filtered-page cursors and millisecond precision", async (context) => {
  const calls = [];
  const released = {
    ...record,
    id: "c99c70e6-1e6a-4c54-b4a0-75786cf4f168",
    type: { type: "email_unsubscribe_released_client", email: "person@example.com" },
  };
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url: new URL(url), method: init.method, body: init.body ? JSON.parse(String(init.body)) : undefined });
    if (calls.length === 1) return response({ items: [], cursor: "filtered:+/=" });
    if (calls.length === 2) return response({ items: [record], cursor: null });
    if (calls.length === 3) return response({ items: [record, released], cursor: null });
    return response(record);
  });
  const arky = createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" });
  const restrictions = arky.identities.messageSuppression;
  const first = await restrictions.find({ space_id: spaceId, index: "suppressions", type: "email_block", status: "active", limit: 50 });
  assert.deepEqual(first, { items: [], cursor: "filtered:+/=" });
  const second = await restrictions.find({ space_id: spaceId, index: "suppressions", limit: 100, cursor: first.cursor });
  assert.deepEqual(second.items, [record]);
  assert.equal(second.items[0].created_at, 0);
  assert.equal(second.items[0].updated_at, 1_800_000_000_123);
  const exact = await restrictions.find({ space_id: spaceId, index: "suppressions", query: "person@example.com" });
  assert.equal(exact.items.length, 2);
  assert.deepEqual(exact.items[1].type, released.type);
  assert.deepEqual(await restrictions.get({ space_id: spaceId, id }), record);
  assert.equal(calls.length, 4);
  assert.deepEqual(calls[0].body, { index: "suppressions", type: "email_block", status: "active", limit: 50 });
  assert.deepEqual(calls[1].body, { index: "suppressions", limit: 100, cursor: "filtered:+/=" });
  assert.deepEqual(calls[2].body, { index: "suppressions", query: "person@example.com" });
  assert.equal(calls[3].url.pathname, `/v1/spaces/${spaceId}/message-suppressions/${id}`);
  assert.equal(calls[3].method, "GET");
});

test("the SDK sends the exact email query parameter without inventing pagination", async (context) => {
  const calls = [];
  context.mock.method(globalThis, "fetch", async (url, init = {}) => {
    calls.push({ url: new URL(url), body: JSON.parse(String(init.body)) });
    return response({ items: [record], cursor: null });
  });
  await createArky({ apiUrl: baseUrl, apiToken: "arky_api_ttttttttttttttttttttttttttttttttttttttttttA" }).identities.messageSuppression.find({ space_id: spaceId, index: "suppressions", query: "person@example.com" });
  assert.deepEqual(calls[0].body, { index: "suppressions", query: "person@example.com" });
});

test("an email unblock that can't reach every email login keeps the Server's refusal and is sent once", async (context) => {
  for (const code of ["EMAIL_SUPPRESSION.CONNECTION_REQUIRED", "EMAIL_SUPPRESSION.CONNECTION_LIMIT"]) {
    const calls = [];
    context.mock.method(globalThis, "fetch", async (url, init = {}) => {
      calls.push({ url: new URL(url), method: init.method, body: JSON.parse(init.body) });
      return new Response(JSON.stringify({ message: "Refused", error: code, status_code: 409, validation_errors: [] }), { status: 409, headers: { "content-type": "application/json" } });
    });
    await assert.rejects(client().releaseEmail({ space_id: spaceId, id, expected_updated_at: 1_800_000_000_123, note: "Bounce fixed" }), (error) => {
      assert.equal(error.code, code);
      assert.equal(error.statusCode, 409);
      return true;
    });
    assert.deepEqual(calls.map((call) => [call.method, call.url.pathname, call.body]), [
      ["POST", `/v1/spaces/${spaceId}/message-suppressions/${id}/unblock-email`, { note: "Bounce fixed", expected_updated_at: 1_800_000_000_123 }],
    ]);
    context.mock.restoreAll();
  }
});
