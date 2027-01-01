import assert from "node:assert/strict";
import test from "node:test";

import {
  ArkyError,
  createArky,
  DurableRequestError,
  DurableRequestError as RootDurableRequestError,
  initialize,
} from "../dist/index.js";
import { DurableRequestError as UtilsDurableRequestError } from "../dist/utils.js";
import { ExclusiveLockManager, MemoryStorage } from "./helpers/durable-request-fixtures.mjs";
import {
  apiUrl,
  checkoutRequest,
  errorResponse,
  factoryId,
  ids,
  idFactories,
  idSequence,
  installGlobal,
  placedAcceptance,
  placedOrder,
  storefrontIdentity,
  recordFetch,
  visitorStorage,
} from "./helpers/arky-fixtures.mjs";

const clientBase = `/v1/spaces/${storefrontIdentity.spaceId}`;
const fields = [
  { id: ids.line, key: "message", type: { type: "text", value: "Hello" } },
  { id: ids.otherLine, key: "about", type: { type: "product", product_id: ids.product } },
];
const recordParams = { space_id: storefrontIdentity.spaceId, collection_id: ids.form, key: "contact-message", fields, language: "en" };

function browser(context) {
  const storage = new MemoryStorage();
  installGlobal(context, "window", globalThis);
  installGlobal(context, "localStorage", storage);
  installGlobal(context, "navigator", { locks: new ExclusiveLockManager() });
  return storage;
}

function clientApi(createId) {
  return createArky({ ...idFactories, createId, apiUrl, sessionStorage: visitorStorage() });
}

function createdRecord(id, overrides = {}) {
  return {
    id,
    space_id: storefrontIdentity.spaceId,
    collection_id: ids.form,
    key: "contact-message",
    fields: fields.map((field) => ({ ...field, schema_field_id: factoryId(90), unique_reference: false })),
    status: { type: "active" },
    created_at: 1,
    updated_at: 1,
    ...overrides,
  };
}

function pendingKeys(storage) {
  return [...storage.values.keys()].filter((key) => key.startsWith("arky:pending-create:v1:"));
}

test("content.collectionRecord.create without an id keeps the factory id until a definite answer", async (context) => {
  const storage = browser(context);
  let answer = "lost";
  const calls = recordFetch(context, (call) => {
    if (answer === "lost") throw new TypeError("Lost response");
    if (answer === "refused") return errorResponse(409, "GENERAL.CONFLICT", "Refused");
    return createdRecord(call.body.id);
  });
  const client = clientApi(idSequence(factoryId(1), factoryId(2), factoryId(3)));

  await assert.rejects(client.content.collectionRecord.create(recordParams), /Lost response/);
  assert.equal(pendingKeys(storage).length, 1);
  answer = "ok";
  assert.equal((await client.content.collectionRecord.create(recordParams)).id, factoryId(1));
  assert.deepEqual(pendingKeys(storage), []);

  answer = "refused";
  await assert.rejects(client.content.collectionRecord.create(recordParams), /Refused/);
  assert.deepEqual(pendingKeys(storage), []);
  answer = "ok";
  await client.content.collectionRecord.create(recordParams);

  assert.deepEqual(calls.map((call) => call.body.id), [factoryId(1), factoryId(1), factoryId(2), factoryId(3)]);
  assert.ok(calls.every((call) => call.path === `${clientBase}/records`));
  assert.equal(JSON.stringify([...storage.values.values()]).includes("Hello"), false);
});

test("a changed record create is a new request, and a wrong answer keeps the pending id", async (context) => {
  const storage = browser(context);
  let answerId = null;
  const calls = recordFetch(context, (call) => createdRecord(answerId ?? call.body.id));
  const client = clientApi(idSequence(factoryId(1), factoryId(2)));
  answerId = ids.submission;
  await assert.rejects(client.content.collectionRecord.create(recordParams), /names another record/);
  assert.equal(pendingKeys(storage).length, 1);
  answerId = null;
  const changed = { ...recordParams, fields: [{ id: ids.line, key: "message", type: { type: "text", value: "Hello again" } }] };
  assert.equal((await client.content.collectionRecord.create(changed)).id, factoryId(2));
  assert.deepEqual(calls.map((call) => call.body.id), [factoryId(1), factoryId(2)]);
  assert.deepEqual(pendingKeys(storage), []);
});

test("an explicit record id is sent as is, and a factory id needs browser storage", async (context) => {
  const calls = recordFetch(context, (call) => createdRecord(call.body.id));
  const client = clientApi(idSequence());
  assert.equal((await client.content.collectionRecord.create({ ...recordParams, id: ids.submission })).id, ids.submission);
  await assert.rejects(client.content.collectionRecord.create(recordParams), /Cannot safely start content record/);
  await assert.rejects(client.content.collectionRecord.create({ ...recordParams, id: "record-1" }), TypeError);
  assert.equal(calls.length, 1);
});

test("a storage failure is a DurableRequestError with code storage, recognised whichever bundle checks it", async (context) => {
  const calls = recordFetch(context, () => {
    throw new Error("Nothing may be sent");
  });
  const error = await clientApi(idSequence()).content.collectionRecord.create(recordParams).catch((caught) => caught);
  assert.match(error.message, /Cannot safely start content record/);
  assert.equal(error.name, "DurableRequestError");
  assert.equal(error.code, "storage");
  assert.ok(error instanceof DurableRequestError);
  assert.ok(error instanceof UtilsDurableRequestError);
  assert.ok(error instanceof RootDurableRequestError);
  assert.ok(error instanceof ArkyError);
  const fromUtils = new UtilsDurableRequestError("storage", "The saved request can't be read");
  assert.ok(fromUtils instanceof DurableRequestError);
  assert.equal(fromUtils.code, "storage");
  const lookalike = Object.assign(new Error("The saved request can't be read"), { name: "DurableRequestError", code: "storage" });
  assert.equal(lookalike instanceof DurableRequestError, false);
  assert.equal(lookalike instanceof ArkyError, false);
  assert.equal(calls.length, 0);
});

test("store.content.collectionRecord.create generates a factory id when none is provided and sends the fields as given", async (context) => {
  browser(context);
  const calls = recordFetch(context, (call) => createdRecord(call.body.id));
  const store = initialize(storefrontIdentity, { ...idFactories, createId: idSequence(factoryId(7)), apiUrl, locale: "en", sessionStorage: visitorStorage() });
  const result = await store.content.collectionRecord.create({ collection_id: ids.form, key: "contact-message", fields, language: "en" });
  assert.equal(result.id, factoryId(7));
  assert.deepEqual(calls[0].body, { id: factoryId(7), collection_id: ids.form, key: "contact-message", fields, language: "en" });
});

test("support start and send reuse their factory ids after a lost answer", async (context) => {
  const storage = browser(context);
  let lose = true;
  const conversationId = factoryId(1);
  const messageId = factoryId(2);
  const calls = recordFetch(context, (call) => {
    if (lose) {
      lose = false;
      throw new TypeError("Lost response");
    }
    const conversation = { id: conversationId, inbox_id: factoryId(3), type: { type: "chat", language: "en" }, subject: "", state: "waiting_for_space", user_read: { type: "unread" }, unread: false, newest_message_at: 1, created_at: 1, updated_at: 1 };
    if (call.path === `${clientBase}/inbox-conversations`) return { conversation, messages: [] };
    return {
      conversation,
      messages: [{ id: call.body.id, conversation_id: conversationId, sequence: 1, type: { type: "chat", text: "Hi", identity_id: ids.user, acting: { type: "self_only" }, media_ids: [] }, created_at: 1, updated_at: 1 }],
    };
  });
  const client = clientApi(idSequence(conversationId, messageId));
  await assert.rejects(client.support.inboxConversation.start({ space_id: storefrontIdentity.spaceId, language: "en", inbox_key: "default", subject: "" }), /Lost response/);
  const started = await client.support.inboxConversation.start({ space_id: storefrontIdentity.spaceId, language: "en", inbox_key: "default", subject: "" });
  assert.equal(started.conversation.id, conversationId);
  lose = true;
  const send = { space_id: storefrontIdentity.spaceId, conversation_id: conversationId, input: { type: "text", text: "Hi" }, media_ids: [] };
  await assert.rejects(client.support.inboxConversation.sendMessage(send), /Lost response/);
  const sent = await client.support.inboxConversation.sendMessage(send);
  assert.equal(sent.messages[0].id, messageId);
  assert.deepEqual(calls.map((call) => [call.path, call.body.id]), [
    [`${clientBase}/inbox-conversations`, conversationId],
    [`${clientBase}/inbox-conversations`, conversationId],
    [`${clientBase}/inbox-conversations/${conversationId}/messages`, messageId],
    [`${clientBase}/inbox-conversations/${conversationId}/messages`, messageId],
  ]);
  assert.deepEqual(pendingKeys(storage), []);
});

test("requestCode keeps its sign-in session id for the same channel and takes a new one for another", async (context) => {
  browser(context);
  let lose = true;
  const calls = recordFetch(context, (call) => {
    if (lose) {
      lose = false;
      throw new TypeError("Lost response");
    }
    return { session_id: call.body.session_id, code_expires_at: 2 };
  });
  const client = createArky({
    ...idFactories,
    createSessionId: idSequence(factoryId(1), factoryId(2), factoryId(3)),
    apiUrl,
    sessionStorage: visitorStorage(),
  });
  const ana = { type: "email", email: "ana@example.test", language: "en" };
  const ivo = { type: "email", email: "ivo@example.test", language: "en" };
  await assert.rejects(client.auth.requestCode({ space_id: ids.space, channel: ana, sms_only: false }), /Lost response/);
  await client.auth.requestCode({ space_id: ids.space, channel: ana, sms_only: false });
  await client.auth.requestCode({ space_id: ids.space, channel: ivo, sms_only: false });
  await client.auth.requestCode({ space_id: ids.space, channel: { ...ivo, language: "hr" }, sms_only: false });
  await client.auth.requestCode({ space_id: ids.space, session_id: ids.submission, channel: ivo, sms_only: false });
  assert.deepEqual(calls.map((call) => [call.path, call.body.session_id, call.body.channel]), [
    [`/v1/spaces/${ids.space}/auth/code`, factoryId(1), ana],
    [`/v1/spaces/${ids.space}/auth/code`, factoryId(1), ana],
    [`/v1/spaces/${ids.space}/auth/code`, factoryId(2), ivo],
    [`/v1/spaces/${ids.space}/auth/code`, factoryId(3), { ...ivo, language: "hr" }],
    [`/v1/spaces/${ids.space}/auth/code`, ids.submission, ivo],
  ]);
  assert.deepEqual(Object.keys(calls[1].body).sort(), ["channel", "session_id", "sms_only"]);
  assert.equal(calls[1].body.sms_only, false);
});

test("a checkout without ids takes them from the factories, keeps them, and blocks a different checkout", async (context) => {
  browser(context);
  const orderId = ids.order;
  let lose = true;
  const calls = recordFetch(context, (call) => {
    if (call.path === `${clientBase}/carts/accept`) {
      if (lose) {
        lose = false;
        throw new TypeError("Lost response");
      }
      return placedAcceptance();
    }
    if (call.path === `${clientBase}/orders/${orderId}`) return placedOrder();
    throw new Error(`Unexpected request ${call.path}`);
  });
  const client = createArky({
    ...idFactories,
    createId: idSequence(orderId),
    createOrderToken: () => checkoutRequest().order_token,
    apiUrl,
    sessionStorage: visitorStorage(),
  });
  const { order_id: _orderId, order_token: _orderToken, ...draft } = checkoutRequest();
  const scopedDraft = { space_id: storefrontIdentity.spaceId, ...draft };
  await assert.rejects(client.commerce.cart.checkout(scopedDraft), /Lost response/);
  assert.equal((await client.commerce.cart.pendingCheckout({ space_id: storefrontIdentity.spaceId })).order_id, orderId);
  await assert.rejects(client.commerce.cart.checkout({ ...scopedDraft, contact_email: { email: "other@example.test", language: "en" } }), /Recover the unfinished cart checkout/);
  assert.deepEqual(await client.commerce.cart.checkout(scopedDraft), placedAcceptance());
  assert.equal(await client.commerce.cart.pendingCheckout({ space_id: storefrontIdentity.spaceId }), null);
  const accepts = calls.filter((call) => call.path === `${clientBase}/carts/accept`);
  assert.equal(accepts.length, 2);
  assert.deepEqual(accepts[0].body, accepts[1].body);
  assert.equal(accepts[0].body.order_id, orderId);
  await assert.rejects(client.commerce.cart.checkout({ ...scopedDraft, order_id: orderId }), /both its order_id and order_token/);
});

test("a challenge token goes with the record create but is no part of the pending request, so a fresh token resends the same id", async (context) => {
  const storage = browser(context);
  let answer = "lost";
  const calls = recordFetch(context, (call) => {
    if (answer === "lost") throw new TypeError("Lost response");
    return createdRecord(call.body.id);
  });
  const client = clientApi(idSequence(factoryId(1), factoryId(2)));
  await assert.rejects(client.content.collectionRecord.create({ ...recordParams, challenge_token: "token-1" }), /Lost response/);
  assert.equal(pendingKeys(storage).length, 1);
  assert.equal(JSON.stringify([...storage.values.values()]).includes("token-1"), false);
  answer = "ok";
  assert.equal((await client.content.collectionRecord.create({ ...recordParams, challenge_token: "token-2" })).id, factoryId(1));
  assert.deepEqual(calls.map((call) => [call.body.id, call.body.challenge_token]), [
    [factoryId(1), "token-1"],
    [factoryId(1), "token-2"],
  ]);
  assert.deepEqual(pendingKeys(storage), []);
});
